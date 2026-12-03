import type {
  ConversationProvider,
  ProviderConnectionStatus,
  ProviderErrorEvent,
  ProviderEventCallbacks,
  ProviderMessage,
  ProviderSession,
  SendTurnPayload,
  SendTurnResult,
  WebChatDirection,
  WebChatSender
} from "./types.ts";

export const MAX_WEBCHAT_MESSAGE_LENGTH = 2000;
export const DEFAULT_HISTORY_PAGE_LIMIT = 100;

const MAX_SSE_RENEWAL_ATTEMPTS = 4;
const MAX_SSE_RENEWAL_BACKOFF_MS = 5_000;

export interface NovvorMessagingConfig {
  /** Exact public origin for Menssage Web Chat v1 API (HTTPS, or HTTP only on loopback). */
  apiBaseUrl: string;
  /** Public widget key scoped to the ENIX web channel (NEVER an enterprise/operator API key). */
  widgetKey: string;
  pollingIntervalMs?: number;
  reconnectDelayMs?: number;
  maxHistoryLimit?: number;
  fetchImpl?: typeof fetch;
}

/** Exact Web Chat v1 POST /v1/chat/:widgetKey/sessions response shape. */
interface WebChatSessionResponse {
  visitorId: string;
  token: string;
  expiresAt?: string;
  resume?: string;
  resumeExpiresAt?: string;
  resumed: boolean;
  widget?: Record<string, unknown>;
}

/** Exact Web Chat v1 POST /v1/chat/messages ack shape. */
interface WebChatSendAck {
  messageId: string;
  duplicate: boolean;
}

/** Exact Web Chat v1 message record from GET /v1/chat/messages or GET /v1/chat/stream. */
interface WebChatMessageRecord {
  id?: string;
  messageId?: string;
  clientMessageId?: string;
  sequence?: number;
  sender?: string;
  direction?: string;
  text?: string;
  content?: unknown;
  createdAt?: string;
}

interface ResumeOutcome {
  ok: boolean;
  sameConversation: boolean;
  sessionLost: boolean;
  stale: boolean;
  retryable?: boolean;
  retryAfterMs?: number;
}

class RetryableSessionRequestError extends Error {
  readonly retryAfterMs?: number;

  constructor(message: string, retryAfterMs?: number) {
    super(message);
    this.retryAfterMs = retryAfterMs;
  }
}

interface ConnectionContext {
  readonly epoch: number;
  visitorId: string | null;
  visitorToken: string | null;
  resumeToken: string | null;
  lastSequence: number;
  readonly abortController: AbortController;
  closed: boolean;
  liveAuthenticated: boolean;
  callbacks: ProviderEventCallbacks;
  connectInFlight: Promise<ProviderSession> | null;
  resumeInFlight: Promise<ResumeOutcome> | null;
  historySyncInFlight: Promise<boolean> | null;
  streamActive: boolean;
  streamRenewalAttempts: number;
  pollTimer: ReturnType<typeof setTimeout> | null;
  reconnectTimer: ReturnType<typeof setTimeout> | null;
}

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

export function validateWebChatApiBaseUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) {
    throw new Error("Menssage adapter requires a non-empty apiBaseUrl.");
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error("Invalid Menssage apiBaseUrl: must be a valid URL.");
  }
  if (parsed.username || parsed.password) {
    throw new Error("Invalid Menssage apiBaseUrl: embedded credentials are forbidden.");
  }
  const protocol = parsed.protocol.toLowerCase();
  const hostname = parsed.hostname.toLowerCase();
  if (protocol === "https:") {
    return trimmed;
  }
  if (protocol === "http:" && LOOPBACK_HOSTS.has(hostname)) {
    return trimmed;
  }
  throw new Error("Invalid Menssage apiBaseUrl: HTTPS is required (HTTP allowed only on loopback).");
}

function normalizeSenderAndDirection(raw: WebChatMessageRecord): {
  sender: WebChatSender;
  direction: WebChatDirection;
  role: ProviderMessage["role"];
  senderLabel?: string;
} {
  const s = String(raw.sender || "").toLowerCase();
  const d = String(raw.direction || "").toLowerCase();

  if (s === "customer" || (!s && d === "inbound")) {
    return { sender: "customer", direction: "inbound", role: "user" };
  }
  if (s === "human") {
    return { sender: "human", direction: "outbound", role: "operator", senderLabel: "Equipo ENIX" };
  }
  if (s === "system") {
    return { sender: "system", direction: "outbound", role: "system" };
  }
  if (s === "api") {
    return { sender: "api", direction: "outbound", role: "system" };
  }
  return { sender: "agent", direction: "outbound", role: "assistant", senderLabel: "Steve" };
}

function extractMessageText(raw: WebChatMessageRecord): string {
  if (typeof raw.text === "string" && raw.text.length > 0) {
    return raw.text;
  }
  if (typeof raw.content === "string" && raw.content.length > 0) {
    return raw.content;
  }
  if (raw.content && typeof raw.content === "object" && typeof (raw.content as { text?: unknown }).text === "string") {
    return (raw.content as { text: string }).text;
  }
  return "";
}

export function parseWebChatMessage(input: unknown): ProviderMessage | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as WebChatMessageRecord;
  const id = String(raw.id ?? raw.messageId ?? "").trim();
  const text = extractMessageText(raw);
  if (!id && !text.trim()) return null;

  const sequence =
    typeof raw.sequence === "number" && Number.isFinite(raw.sequence) ? raw.sequence : undefined;
  const meta = normalizeSenderAndDirection(raw);

  return {
    id: id || `seq-${sequence ?? Date.now()}`,
    clientMessageId:
      typeof raw.clientMessageId === "string" && raw.clientMessageId.trim()
        ? raw.clientMessageId.trim()
        : undefined,
    sequence,
    sender: meta.sender,
    direction: meta.direction,
    role: meta.role,
    senderLabel: meta.senderLabel,
    text,
    createdAt: typeof raw.createdAt === "string" && raw.createdAt ? raw.createdAt : new Date().toISOString()
  };
}

function parseRetryAfterMs(headerVal: string | null): number {
  if (!headerVal) return 4000;
  const seconds = Number(headerVal);
  if (Number.isFinite(seconds) && seconds > 0) {
    return Math.min(30_000, Math.max(1000, Math.round(seconds * 1000)));
  }
  const dateMs = Date.parse(headerVal);
  if (Number.isFinite(dateMs)) {
    return Math.min(30_000, Math.max(1000, dateMs - Date.now()));
  }
  return 4000;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

/**
 * Menssage (NOVVOR Messaging) Web Chat v1 Transport Adapter:
 * - POST /v1/chat/:widgetKey/sessions        -> { visitorId, token, expiresAt, resume, resumeExpiresAt, resumed, widget }
 * - POST /v1/chat/messages                   -> { text, clientMessageId } -> 202 { messageId, duplicate }
 * - GET  /v1/chat/messages?after=N&limit=100 -> { messages } (paginated until exhausted)
 * - GET  /v1/chat/stream?after=N             -> SSE over fetch ReadableStream (Bearer header only)
 *
 * Strict invariants:
 * 1. Validated HTTPS origin (HTTP only on loopback); all requests use credentials:"omit", redirect:"error", cache:"no-store".
 * 2. Every async operation captures its ConnectionContext and validates `isCurrentContext(ctx)` after every await
 *    BEFORE renewing on 401, retrying, modifying cursor/credentials, emitting events, or scheduling streams/polls.
 * 3. Visitor credentials live strictly in memory (never in URL, localStorage, sessionStorage, cookies, analytics, or logs).
 * 4. Same-visitor continuity enforced strictly (`resumed === true` AND exact `visitorId`).
 * 5. Zero silent fallback to ENIX commercial backend.
 */
export class NovvorMessagingProvider implements ConversationProvider {
  public readonly kind = "novvor-messaging" as const;

  private readonly rawApiBaseUrl: string;
  private readonly widgetKey: string;
  private readonly pollingIntervalMs: number;
  private readonly reconnectDelayMs: number;
  private readonly maxHistoryLimit: number;
  private readonly fetchImpl: typeof fetch;

  // Preserved in-memory continuity across disconnect() -> reopen connect() (same mounted page)
  private preservedVisitorId: string | null = null;
  private preservedResumeToken: string | null = null;
  private preservedLastSequence = 0;
  private readonly seenMessageIds = new Set<string>();
  private lastCallbacks: ProviderEventCallbacks = {};

  // Active connection context & monotonic epoch
  private epochCounter = 0;
  private activeContext: ConnectionContext | null = null;

  constructor(config: NovvorMessagingConfig) {
    this.rawApiBaseUrl = config.apiBaseUrl.trim().replace(/\/+$/, "");
    this.widgetKey = config.widgetKey.trim();
    this.pollingIntervalMs = Math.max(150, config.pollingIntervalMs ?? 3500);
    this.reconnectDelayMs = Math.max(50, config.reconnectDelayMs ?? 600);
    this.maxHistoryLimit = Math.min(100, Math.max(1, config.maxHistoryLimit ?? DEFAULT_HISTORY_PAGE_LIMIT));
    this.fetchImpl = config.fetchImpl ?? globalThis.fetch.bind(globalThis);
  }

  public get isNovvorMessagingLive(): boolean {
    const ctx = this.activeContext;
    return Boolean(
      ctx &&
        !ctx.closed &&
        ctx.liveAuthenticated &&
        ctx.visitorId &&
        ctx.visitorToken &&
        !ctx.abortController.signal.aborted
    );
  }

  public getContextEpoch(): number {
    return this.activeContext?.epoch ?? this.epochCounter;
  }

  public getVisitorId(): string | null {
    return this.activeContext?.visitorId ?? this.preservedVisitorId;
  }

  public getCurrentSequence(): number {
    return this.activeContext?.lastSequence ?? this.preservedLastSequence;
  }

  private isCurrentContext(ctx: ConnectionContext): boolean {
    return !ctx.closed && this.activeContext === ctx && !ctx.abortController.signal.aborted;
  }

  private emitStatus(ctx: ConnectionContext, status: ProviderConnectionStatus): void {
    if (!this.isCurrentContext(ctx)) return;
    ctx.callbacks.onStatusChange?.(status);
  }

  private emitError(ctx: ConnectionContext, err: ProviderErrorEvent): void {
    if (!this.isCurrentContext(ctx)) return;
    ctx.callbacks.onError?.(err);
  }

  private emitMessage(ctx: ConnectionContext, msg: ProviderMessage): void {
    if (!this.isCurrentContext(ctx)) return;
    ctx.callbacks.onMessage?.(msg);
  }

  private clearContextTimers(ctx: ConnectionContext): void {
    if (ctx.pollTimer) {
      clearTimeout(ctx.pollTimer);
      ctx.pollTimer = null;
    }
    if (ctx.reconnectTimer) {
      clearTimeout(ctx.reconnectTimer);
      ctx.reconnectTimer = null;
    }
  }

  private closeContext(ctx: ConnectionContext | null): void {
    if (!ctx) return;
    ctx.closed = true;
    ctx.liveAuthenticated = false;
    ctx.streamActive = false;
    ctx.connectInFlight = null;
    ctx.resumeInFlight = null;
    ctx.historySyncInFlight = null;
    this.clearContextTimers(ctx);
    if (!ctx.abortController.signal.aborted) {
      ctx.abortController.abort();
    }
  }

  private secureRequestInit(
    ctx: ConnectionContext,
    method: "GET" | "POST",
    extraHeaders?: Record<string, string>,
    body?: string,
    includeBearer = true
  ): RequestInit {
    const headers: Record<string, string> = {
      Accept: "application/json",
      ...extraHeaders
    };
    if (includeBearer && ctx.visitorToken) {
      headers.Authorization = `Bearer ${ctx.visitorToken}`;
    }
    return {
      method,
      signal: ctx.abortController.signal,
      credentials: "omit",
      redirect: "error",
      cache: "no-store",
      headers,
      ...(body !== undefined ? { body } : {})
    };
  }

  private ingestMessagesForContext(ctx: ConnectionContext, items: unknown[], emit = true): ProviderMessage[] {
    if (!this.isCurrentContext(ctx)) return [];

    // Parse first and sort ascending by sequence if present so cursor never advances past unapplied records
    const parsed: ProviderMessage[] = [];
    for (const raw of items) {
      const msg = parseWebChatMessage(raw);
      if (msg) parsed.push(msg);
    }

    parsed.sort((a, b) => {
      const sa = typeof a.sequence === "number" ? a.sequence : Number.MAX_SAFE_INTEGER;
      const sb = typeof b.sequence === "number" ? b.sequence : Number.MAX_SAFE_INTEGER;
      return sa - sb;
    });

    const accepted: ProviderMessage[] = [];
    for (const msg of parsed) {
      if (!this.isCurrentContext(ctx)) break;

      if (typeof msg.sequence === "number" && msg.sequence > ctx.lastSequence) {
        ctx.lastSequence = msg.sequence;
        this.preservedLastSequence = Math.max(this.preservedLastSequence, msg.sequence);
      }

      if (this.seenMessageIds.has(msg.id)) {
        continue;
      }

      this.seenMessageIds.add(msg.id);
      accepted.push(msg);
      if (emit) {
        this.emitMessage(ctx, msg);
      }
    }
    return accepted;
  }

  private async requestSession(
    ctx: ConnectionContext,
    resume: string | null
  ): Promise<WebChatSessionResponse> {
    let validBaseUrl: string;
    try {
      validBaseUrl = validateWebChatApiBaseUrl(this.rawApiBaseUrl);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Origen de API inválido.";
      this.emitStatus(ctx, "error");
      this.emitError(ctx, { code: "invalid_origin", message: msg });
      throw e;
    }

    if (!this.widgetKey) {
      throw new Error("Menssage adapter requires widgetKey.");
    }

    let res: Response;
    try {
      res = await this.fetchImpl(
        `${validBaseUrl}/v1/chat/${encodeURIComponent(this.widgetKey)}/sessions`,
        this.secureRequestInit(
          ctx,
          "POST",
          { "Content-Type": "application/json" },
          JSON.stringify(resume ? { resume } : {}),
          false
        )
      );
    } catch (error) {
      if (!this.isCurrentContext(ctx)) throw new Error("STALE_CONTEXT");
      throw new RetryableSessionRequestError(
        error instanceof Error ? error.message : "Web Chat session request failed"
      );
    }

    if (!this.isCurrentContext(ctx)) {
      throw new Error("STALE_CONTEXT");
    }

    if (res.status === 403) {
      this.emitStatus(ctx, "error");
      this.emitError(ctx, {
        code: "forbidden_origin",
        message: "Origen no autorizado para conectarse al canal de mensajería."
      });
      throw new Error("HTTP 403 forbidden_origin");
    }

    if (res.status === 429) {
      const retryAfterMs = parseRetryAfterMs(res.headers.get("retry-after"));
      this.emitError(ctx, {
        code: "rate_limited",
        message: "Demasiadas solicitudes al canal de mensajería. Espera unos segundos.",
        retryAfterMs
      });
      throw new RetryableSessionRequestError(`HTTP 429 (retry after ${retryAfterMs}ms)`, retryAfterMs);
    }

    if (res.status === 408 || res.status >= 500) {
      const retryAfter = res.headers.get("retry-after");
      throw new RetryableSessionRequestError(
        `Failed to open Web Chat v1 session (HTTP ${res.status})`,
        retryAfter ? parseRetryAfterMs(retryAfter) : undefined
      );
    }
    if (!res.ok) {
      throw new Error(`Failed to open Web Chat v1 session (HTTP ${res.status})`);
    }

    const data = await res.json().catch(() => null);
    if (!this.isCurrentContext(ctx)) {
      throw new Error("STALE_CONTEXT");
    }

    if (!isPlainObject(data)) {
      throw new Error("Invalid Web Chat v1 session response: expected JSON object.");
    }

    const visitorId = typeof data.visitorId === "string" ? data.visitorId.trim() : "";
    const token = typeof data.token === "string" ? data.token.trim() : "";
    const resumed = typeof data.resumed === "boolean" ? data.resumed : null;

    if (!visitorId || !token || resumed === null) {
      throw new Error(
        "Invalid Web Chat v1 session response: expected non-empty visitorId, token, and boolean resumed."
      );
    }

    const resumeVal =
      typeof data.resume === "string" && data.resume.trim() ? data.resume.trim() : undefined;

    return {
      visitorId,
      token,
      expiresAt: typeof data.expiresAt === "string" ? data.expiresAt : undefined,
      resume: resumeVal,
      resumeExpiresAt: typeof data.resumeExpiresAt === "string" ? data.resumeExpiresAt : undefined,
      resumed,
      widget: isPlainObject(data.widget) ? data.widget : undefined
    };
  }

  /**
   * Attempts to recover the SAME conversation within `ctx` after a 401.
   * Shared per context so concurrent 401s trigger only ONE renewal request.
   * Returns `sameConversation: true` ONLY when Menssage confirms `resumed === true`
   * AND returns the exact same `visitorId`.
   */
  private async attemptSameConversationResume(ctx: ConnectionContext): Promise<ResumeOutcome> {
    if (!this.isCurrentContext(ctx)) {
      return { ok: false, sameConversation: false, sessionLost: false, stale: true };
    }
    if (ctx.resumeInFlight) {
      return ctx.resumeInFlight;
    }

    const previousVisitorId = ctx.visitorId ?? this.preservedVisitorId;
    const savedResume = ctx.resumeToken ?? this.preservedResumeToken;

    if (!previousVisitorId || !savedResume) {
      ctx.liveAuthenticated = false;
      ctx.visitorToken = null;
      this.emitStatus(ctx, "session_lost");
      return { ok: false, sameConversation: false, sessionLost: true, stale: false };
    }

    const promise: Promise<ResumeOutcome> = (async () => {
      try {
        const data = await this.requestSession(ctx, savedResume);
        if (!this.isCurrentContext(ctx)) {
          return { ok: false, sameConversation: false, sessionLost: false, stale: true };
        }

        const sameConversation = data.resumed === true && data.visitorId === previousVisitorId;
        if (!sameConversation) {
          ctx.liveAuthenticated = false;
          ctx.visitorToken = null;
          this.clearContextTimers(ctx);
          this.emitStatus(ctx, "session_lost");
          return { ok: false, sameConversation: false, sessionLost: true, stale: false };
        }

        // Rotate bearer strictly within the same visitor identity
        ctx.visitorId = data.visitorId;
        ctx.visitorToken = data.token;
        if (data.resume) {
          ctx.resumeToken = data.resume;
          this.preservedResumeToken = data.resume;
        }
        ctx.liveAuthenticated = true;
        return { ok: true, sameConversation: true, sessionLost: false, stale: false };
      } catch (e) {
        if ((e instanceof Error && e.message === "STALE_CONTEXT") || !this.isCurrentContext(ctx)) {
          return { ok: false, sameConversation: false, sessionLost: false, stale: true };
        }
        const retryableError = e instanceof RetryableSessionRequestError ? e : undefined;
        return {
          ok: false,
          sameConversation: false,
          sessionLost: false,
          stale: false,
          retryable: Boolean(retryableError),
          retryAfterMs: retryableError?.retryAfterMs
        };
      }
    })();

    ctx.resumeInFlight = promise;
    void promise.finally(() => {
      if (ctx.resumeInFlight === promise) {
        ctx.resumeInFlight = null;
      }
    });
    return promise;
  }

  public async connect(callbacks: ProviderEventCallbacks = {}): Promise<ProviderSession> {
    this.lastCallbacks = callbacks;

    // Share concurrent open within the same active context
    if (this.activeContext && !this.activeContext.closed && this.activeContext.connectInFlight) {
      this.activeContext.callbacks = callbacks;
      return this.activeContext.connectInFlight;
    }

    // If already live on current context, update callbacks and return snapshot
    if (this.isNovvorMessagingLive && this.activeContext) {
      this.activeContext.callbacks = callbacks;
      return {
        provider: "novvor-messaging",
        visitorId: this.activeContext.visitorId!,
        resumed: true,
        lastSequence: this.activeContext.lastSequence,
        isNovvorMessagingLive: true
      };
    }

    // Close any prior non-live context and create a fresh ConnectionContext
    this.closeContext(this.activeContext);
    const epoch = ++this.epochCounter;
    const ctx: ConnectionContext = {
      epoch,
      visitorId: this.preservedVisitorId,
      visitorToken: null,
      resumeToken: this.preservedResumeToken,
      lastSequence: this.preservedLastSequence,
      abortController: new AbortController(),
      closed: false,
      liveAuthenticated: false,
      callbacks,
      connectInFlight: null,
      resumeInFlight: null,
      historySyncInFlight: null,
      streamActive: false,
      streamRenewalAttempts: 0,
      pollTimer: null,
      reconnectTimer: null
    };
    this.activeContext = ctx;

    const connectPromise = (async (): Promise<ProviderSession> => {
      this.emitStatus(ctx, "connecting");

      const previousVisitorId = ctx.visitorId;
      const isReopen = Boolean(previousVisitorId);

      if (isReopen && !ctx.resumeToken) {
        ctx.liveAuthenticated = false;
        ctx.visitorToken = null;
        this.emitStatus(ctx, "session_lost");
        this.emitError(ctx, {
          code: "session_lost",
          message: "La sesión anterior expiró. Decide si deseas iniciar una nueva conversación."
        });
        return {
          provider: "novvor-messaging",
          visitorId: previousVisitorId!,
          resumed: false,
          lastSequence: ctx.lastSequence,
          isNovvorMessagingLive: false
        };
      }

      let data: WebChatSessionResponse;
      try {
        data = await this.requestSession(ctx, ctx.resumeToken);
      } catch (e) {
        if ((e instanceof Error && e.message === "STALE_CONTEXT") || !this.isCurrentContext(ctx)) {
          return {
            provider: "novvor-messaging",
            visitorId: this.getVisitorId() || "",
            resumed: false,
            lastSequence: this.getCurrentSequence(),
            isNovvorMessagingLive: this.isNovvorMessagingLive,
            stale: true
          };
        }
        throw e;
      }

      if (!this.isCurrentContext(ctx)) {
        return {
          provider: "novvor-messaging",
          visitorId: this.getVisitorId() || "",
          resumed: false,
          lastSequence: this.getCurrentSequence(),
          isNovvorMessagingLive: this.isNovvorMessagingLive,
          stale: true
        };
      }

      // Strict identity guard on reopen: MUST confirm resumed:true AND exact same visitorId
      if (isReopen && (data.resumed !== true || data.visitorId !== previousVisitorId)) {
        ctx.liveAuthenticated = false;
        ctx.visitorToken = null;
        this.emitStatus(ctx, "session_lost");
        this.emitError(ctx, {
          code: "session_lost",
          message: "No pudimos recuperar la conversación anterior. Puedes iniciar una nueva conversación cuando quieras."
        });
        return {
          provider: "novvor-messaging",
          visitorId: previousVisitorId!,
          resumed: false,
          lastSequence: ctx.lastSequence,
          isNovvorMessagingLive: false
        };
      }

      ctx.visitorId = data.visitorId;
      ctx.visitorToken = data.token;
      if (data.resume) ctx.resumeToken = data.resume;
      ctx.liveAuthenticated = true;

      this.preservedVisitorId = data.visitorId;
      if (data.resume) this.preservedResumeToken = data.resume;

      // On resumed session (or reopen), sync all pending history pages BEFORE opening SSE
      if (data.resumed) {
        const synced = await this.syncHistoryToHead(ctx);
        if (!this.isCurrentContext(ctx)) {
          return {
            provider: "novvor-messaging",
            visitorId: this.getVisitorId() || "",
            resumed: false,
            lastSequence: this.getCurrentSequence(),
            isNovvorMessagingLive: this.isNovvorMessagingLive,
            stale: true
          };
        }
        if (!synced && !ctx.liveAuthenticated) {
          return {
            provider: "novvor-messaging",
            visitorId: data.visitorId,
            resumed: false,
            lastSequence: ctx.lastSequence,
            isNovvorMessagingLive: false
          };
        }
      }

      if (this.isCurrentContext(ctx) && ctx.liveAuthenticated) {
        void this.startStreamOrFallback(ctx);
      }

      return {
        provider: "novvor-messaging",
        visitorId: data.visitorId,
        resumed: data.resumed,
        lastSequence: ctx.lastSequence,
        isNovvorMessagingLive: ctx.liveAuthenticated,
        widget: data.widget
      };
    })().finally(() => {
      if (ctx.connectInFlight === connectPromise) {
        ctx.connectInFlight = null;
      }
    });

    ctx.connectInFlight = connectPromise;
    return connectPromise;
  }

  /**
   * Explicitly starts a brand-new conversation when the visitor chooses to after `session_lost`.
   * Invalidates every old request, clears preserved identity/cursor/seenIds, and opens a fresh session.
   */
  public async startNewSession(callbacks?: ProviderEventCallbacks): Promise<ProviderSession> {
    this.closeContext(this.activeContext);
    this.activeContext = null;
    this.epochCounter += 1;
    this.preservedVisitorId = null;
    this.preservedResumeToken = null;
    this.preservedLastSequence = 0;
    this.seenMessageIds.clear();
    return this.connect(callbacks ?? this.lastCallbacks);
  }

  /**
   * Fetches a single page of history for the active context.
   */
  public async fetchHistory(afterSequence = 0, limit = this.maxHistoryLimit): Promise<ProviderMessage[]> {
    const ctx = this.activeContext;
    if (!ctx || !this.isCurrentContext(ctx) || !ctx.visitorToken) return [];
    const page = await this.fetchHistoryPageForContext(ctx, afterSequence, limit);
    return page.messages;
  }

  private async fetchHistoryPageForContext(
    ctx: ConnectionContext,
    afterSequence: number,
    limit: number
  ): Promise<{ ok: boolean; messages: ProviderMessage[]; rawCount: number }> {
    if (!this.isCurrentContext(ctx) || !ctx.visitorToken) {
      return { ok: false, messages: [], rawCount: 0 };
    }

    const validBaseUrl = validateWebChatApiBaseUrl(this.rawApiBaseUrl);
    const safeAfter = Math.max(0, Math.floor(afterSequence));
    const safeLimit = Math.min(100, Math.max(1, Math.floor(limit)));
    const url = `${validBaseUrl}/v1/chat/messages?after=${safeAfter}&limit=${safeLimit}`;

    const exec = () => this.fetchImpl(url, this.secureRequestInit(ctx, "GET"));

    let res: Response;
    try {
      res = await exec();
    } catch {
      return { ok: false, messages: [], rawCount: 0 };
    }

    // Check context BEFORE handling 401 so a stale 401 NEVER triggers renewal!
    if (!this.isCurrentContext(ctx)) {
      return { ok: false, messages: [], rawCount: 0 };
    }

    if (res.status === 401) {
      const recovered = await this.attemptSameConversationResume(ctx);
      if (recovered.stale || !this.isCurrentContext(ctx)) {
        return { ok: false, messages: [], rawCount: 0 };
      }
      if (recovered.sameConversation) {
        try {
          res = await exec();
        } catch {
          return { ok: false, messages: [], rawCount: 0 };
        }
        if (!this.isCurrentContext(ctx)) {
          return { ok: false, messages: [], rawCount: 0 };
        }
      } else if (recovered.sessionLost) {
        this.emitError(ctx, {
          code: "session_lost",
          message: "Tu sesión anterior expiró. Puedes iniciar una nueva conversación cuando quieras."
        });
        return { ok: false, messages: [], rawCount: 0 };
      } else {
        return { ok: false, messages: [], rawCount: 0 };
      }
    }

    if (res.status === 403) {
      this.emitError(ctx, {
        code: "forbidden_origin",
        message: "Origen no autorizado para leer mensajes."
      });
      return { ok: false, messages: [], rawCount: 0 };
    }

    if (res.status === 429) {
      const retryAfterMs = parseRetryAfterMs(res.headers.get("retry-after"));
      this.emitError(ctx, {
        code: "rate_limited",
        message: "Límite temporal de lectura alcanzado.",
        retryAfterMs
      });
      return { ok: false, messages: [], rawCount: 0 };
    }

    if (!res.ok) {
      return { ok: false, messages: [], rawCount: 0 };
    }

    const payload = (await res.json().catch(() => null)) as
      | { messages?: unknown[]; items?: unknown[] }
      | unknown[]
      | null;

    if (!this.isCurrentContext(ctx)) {
      return { ok: false, messages: [], rawCount: 0 };
    }

    const list = Array.isArray(payload)
      ? payload
      : isPlainObject(payload) && Array.isArray(payload.messages)
        ? payload.messages
        : isPlainObject(payload) && Array.isArray(payload.items)
          ? payload.items
          : [];

    const applied = this.ingestMessagesForContext(ctx, list, true);
    return { ok: true, messages: applied, rawCount: list.length };
  }

  /**
   * Drains ALL pending history pages from `ctx.lastSequence` using `limit=100`
   * until a page returns fewer than `limit` items (or cursor no longer advances).
   * Shared per context so history pages are strictly ordered and never skip pages.
   */
  private async syncHistoryToHead(ctx: ConnectionContext): Promise<boolean> {
    if (!this.isCurrentContext(ctx) || !ctx.liveAuthenticated) return false;
    if (ctx.historySyncInFlight) return ctx.historySyncInFlight;

    const promise = (async () => {
      const limit = this.maxHistoryLimit;
      const MAX_PAGES = 50;
      for (let pageIndex = 0; pageIndex < MAX_PAGES; pageIndex += 1) {
        if (!this.isCurrentContext(ctx) || !ctx.liveAuthenticated) return false;
        const cursorBefore = ctx.lastSequence;
        const result = await this.fetchHistoryPageForContext(ctx, cursorBefore, limit);
        if (!this.isCurrentContext(ctx)) return false;
        if (!result.ok) return false;
        // Stop if page was not full or if server cursor didn't advance (prevent infinite loop)
        if (result.rawCount < limit || ctx.lastSequence <= cursorBefore) {
          return true;
        }
      }
      return true;
    })().finally(() => {
      if (ctx.historySyncInFlight === promise) {
        ctx.historySyncInFlight = null;
      }
    });

    ctx.historySyncInFlight = promise;
    return promise;
  }

  /**
   * Sends `{ text, clientMessageId }` to `POST /v1/chat/messages` and strictly validates
   * `{ messageId: non-empty string, duplicate: boolean }`.
   * On 401: only renews if `ctx` is still current; retries ONLY if Menssage confirms
   * `resumed === true` AND exact same `visitorId`.
   */
  public async sendMessage(payload: SendTurnPayload): Promise<SendTurnResult> {
    const ctx = this.activeContext;
    if (!ctx || !this.isCurrentContext(ctx) || !ctx.visitorId || !ctx.visitorToken || !ctx.liveAuthenticated) {
      return {
        accepted: false,
        errorCode: "not_connected",
        errorMessage: "La sesión de chat aún no está conectada."
      };
    }

    if (payload.text.length > MAX_WEBCHAT_MESSAGE_LENGTH) {
      return {
        accepted: false,
        errorCode: "invalid_payload",
        errorMessage: `El mensaje supera el máximo de ${MAX_WEBCHAT_MESSAGE_LENGTH} caracteres.`
      };
    }

    let validBaseUrl: string;
    try {
      validBaseUrl = validateWebChatApiBaseUrl(this.rawApiBaseUrl);
    } catch (e) {
      return {
        accepted: false,
        errorCode: "invalid_origin",
        errorMessage: e instanceof Error ? e.message : "Origen de API inválido."
      };
    }

    const exec = () =>
      this.fetchImpl(
        `${validBaseUrl}/v1/chat/messages`,
        this.secureRequestInit(
          ctx,
          "POST",
          { "Content-Type": "application/json" },
          JSON.stringify({
            text: payload.text,
            clientMessageId: payload.clientMessageId
          })
        )
      );

    let res: Response;
    try {
      res = await exec();
    } catch {
      if (!this.isCurrentContext(ctx)) {
        return { accepted: false, stale: true, errorCode: "stale_context" };
      }
      this.emitError(ctx, {
        code: "network_error",
        message: "No pudimos confirmar el envío. Conservamos tu mensaje para reintentar.",
        unsentText: payload.text,
        unsentClientMessageId: payload.clientMessageId
      });
      return {
        accepted: false,
        errorCode: "network_error",
        errorMessage: "No pudimos confirmar el envío. Conservamos tu mensaje para reintentar."
      };
    }

    // Discard late response BEFORE 401 renewal or any state emission!
    if (!this.isCurrentContext(ctx)) {
      return { accepted: false, stale: true, errorCode: "stale_context" };
    }

    if (res.status === 401) {
      const recovered = await this.attemptSameConversationResume(ctx);
      if (recovered.stale || !this.isCurrentContext(ctx)) {
        return { accepted: false, stale: true, errorCode: "stale_context" };
      }
      if (recovered.sameConversation) {
        try {
          res = await exec();
        } catch {
          if (!this.isCurrentContext(ctx)) {
            return { accepted: false, stale: true, errorCode: "stale_context" };
          }
          return {
            accepted: false,
            errorCode: "network_error",
            errorMessage: "Error de red al reintentar el envío."
          };
        }
        if (!this.isCurrentContext(ctx)) {
          return { accepted: false, stale: true, errorCode: "stale_context" };
        }
      } else if (recovered.sessionLost) {
        this.emitError(ctx, {
          code: "session_lost",
          message:
            "La conversación anterior expiró. No reenviamos tu mensaje automáticamente; decide si iniciar una nueva conversación.",
          unsentText: payload.text,
          unsentClientMessageId: payload.clientMessageId
        });
        return {
          accepted: false,
          sessionLost: true,
          errorCode: "session_lost",
          errorMessage: "La sesión anterior expiró. Decide si deseas iniciar una nueva conversación."
        };
      } else {
        return {
          accepted: false,
          errorCode: "network_error",
          errorMessage: "No pudimos renovar la sesión para confirmar el envío."
        };
      }
    }

    if (res.status === 403) {
      this.emitError(ctx, {
        code: "forbidden_origin",
        message: "Origen no autorizado para enviar mensajes."
      });
      return {
        accepted: false,
        errorCode: "forbidden_origin",
        errorMessage: "Origen no autorizado."
      };
    }

    if (res.status === 429) {
      const retryAfterMs = parseRetryAfterMs(res.headers.get("retry-after"));
      this.emitError(ctx, {
        code: "rate_limited",
        message: "Demasiados mensajes seguidos. Espera unos segundos antes de reintentar.",
        retryAfterMs,
        unsentText: payload.text,
        unsentClientMessageId: payload.clientMessageId
      });
      return {
        accepted: false,
        errorCode: "rate_limited",
        retryAfterMs,
        errorMessage: "Espera unos segundos antes de reintentar."
      };
    }

    if (!res.ok) {
      return {
        accepted: false,
        errorCode: "http_error",
        errorMessage: `No pudimos confirmar el envío (HTTP ${res.status}).`
      };
    }

    const ack = (await res.json().catch(() => null)) as Partial<WebChatSendAck> | null;
    if (!this.isCurrentContext(ctx)) {
      return { accepted: false, stale: true, errorCode: "stale_context" };
    }

    // Strict Web Chat v1 ack validation: messageId MUST be a non-empty string AND duplicate MUST be a real boolean.
    const messageId =
      isPlainObject(ack) && typeof ack.messageId === "string" ? ack.messageId.trim() : "";
    const hasValidDuplicate = isPlainObject(ack) && typeof ack.duplicate === "boolean";

    if (!messageId || !hasValidDuplicate) {
      this.emitError(ctx, {
        code: "http_error",
        message: "No pudimos confirmar el acuse del servidor. Conservamos tu envío para reintentar.",
        unsentText: payload.text,
        unsentClientMessageId: payload.clientMessageId
      });
      return {
        accepted: false,
        errorCode: "http_error",
        errorMessage: "Acuse incompleto del servidor de mensajería."
      };
    }

    return {
      accepted: true,
      messageId,
      duplicate: ack.duplicate as boolean
    };
  }

  private async startStreamOrFallback(ctx: ConnectionContext): Promise<void> {
    if (!this.isCurrentContext(ctx) || !ctx.liveAuthenticated || !ctx.visitorToken) return;
    // Guarantee strictly ONE active stream per context
    if (ctx.streamActive) return;

    ctx.streamActive = true;
    const validBaseUrl = validateWebChatApiBaseUrl(this.rawApiBaseUrl);
    const streamUrl = `${validBaseUrl}/v1/chat/stream?after=${ctx.lastSequence}`;

    let shouldRenewSession = false;
    let shouldReconnectSse = false;
    let shouldFallbackPoll = false;
    let pollDelayMs = this.pollingIntervalMs;

    try {
      const res = await this.fetchImpl(
        streamUrl,
        this.secureRequestInit(ctx, "GET", { Accept: "text/event-stream" })
      );

      if (!this.isCurrentContext(ctx)) return;

      if (res.status === 401) {
        shouldRenewSession = true;
      } else if (res.status === 403) {
        this.emitStatus(ctx, "error");
        this.emitError(ctx, {
          code: "forbidden_origin",
          message: "Origen no autorizado para abrir el stream de mensajería."
        });
        return;
      } else if (res.status === 429) {
        pollDelayMs = parseRetryAfterMs(res.headers.get("retry-after"));
        shouldFallbackPoll = true;
      } else if (!res.ok || !res.body) {
        shouldFallbackPoll = true;
      } else {
        ctx.streamRenewalAttempts = 0;
        this.emitStatus(ctx, "streaming");
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (this.isCurrentContext(ctx)) {
          const { done, value } = await reader.read();
          if (!this.isCurrentContext(ctx)) {
            try {
              await reader.cancel();
            } catch {
              // Ignore cancel errors on closed stream
            }
            return;
          }
          if (done) {
            // Normal SSE close (e.g. Menssage 55s idle timeout) -> reconnect cleanly
            shouldReconnectSse = true;
            break;
          }
          buffer += decoder.decode(value, { stream: true });

          const frames = buffer.split(/\r?\n\r?\n/);
          buffer = frames.pop() || "";

          for (const frame of frames) {
            if (!this.isCurrentContext(ctx)) return;
            this.handleSseFrame(ctx, frame);
          }
        }
      }
    } catch {
      if (this.isCurrentContext(ctx)) {
        shouldFallbackPoll = true;
      }
    } finally {
      ctx.streamActive = false;
    }

    if (!this.isCurrentContext(ctx) || !ctx.liveAuthenticated) return;

    if (shouldRenewSession) {
      void this.recoverStreamSession(ctx);
    } else if (shouldReconnectSse) {
      this.scheduleSseReconnect(ctx);
    } else if (shouldFallbackPoll) {
      this.schedulePolling(ctx, pollDelayMs);
    }
  }

  private async recoverStreamSession(ctx: ConnectionContext): Promise<void> {
    if (!this.isCurrentContext(ctx) || !ctx.liveAuthenticated) return;

    if (ctx.streamRenewalAttempts < MAX_SSE_RENEWAL_ATTEMPTS) {
      ctx.streamRenewalAttempts += 1;
      this.emitStatus(ctx, "reconnecting");
      const recovered = await this.attemptSameConversationResume(ctx);
      if (!this.isCurrentContext(ctx) || recovered.stale || recovered.sessionLost) return;
      if (recovered.sameConversation) {
        void this.startStreamOrFallback(ctx);
        return;
      }
      if (recovered.retryable && ctx.streamRenewalAttempts < MAX_SSE_RENEWAL_ATTEMPTS) {
        const backoff = Math.min(
          this.reconnectDelayMs * 2 ** (ctx.streamRenewalAttempts - 1),
          MAX_SSE_RENEWAL_BACKOFF_MS
        );
        ctx.reconnectTimer = setTimeout(() => {
          ctx.reconnectTimer = null;
          void this.recoverStreamSession(ctx);
        }, Math.max(backoff, recovered.retryAfterMs ?? 0));
        return;
      }
    }

    ctx.liveAuthenticated = false;
    ctx.visitorToken = null;
    this.clearContextTimers(ctx);
    this.emitStatus(ctx, "error");
  }

  private scheduleSseReconnect(ctx: ConnectionContext): void {
    if (!this.isCurrentContext(ctx) || !ctx.liveAuthenticated) return;
    this.emitStatus(ctx, "reconnecting");
    if (ctx.reconnectTimer) clearTimeout(ctx.reconnectTimer);
    ctx.reconnectTimer = setTimeout(async () => {
      ctx.reconnectTimer = null;
      if (!this.isCurrentContext(ctx) || !ctx.liveAuthenticated) return;
      // Sync any messages missed during the brief reconnect window before reopening SSE
      await this.syncHistoryToHead(ctx);
      if (!this.isCurrentContext(ctx) || !ctx.liveAuthenticated) return;
      void this.startStreamOrFallback(ctx);
    }, this.reconnectDelayMs);
  }

  private handleSseFrame(ctx: ConnectionContext, frame: string): void {
    if (!this.isCurrentContext(ctx)) return;
    const lines = frame.split(/\r?\n/);
    const dataLines: string[] = [];
    for (const line of lines) {
      if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).trim());
      }
    }
    if (dataLines.length === 0) return;
    const rawJson = dataLines.join("\n");
    if (!rawJson || rawJson === "[DONE]") return;

    try {
      const parsed = JSON.parse(rawJson) as { message?: unknown; messages?: unknown[] } | Record<string, unknown>;
      if (Array.isArray((parsed as { messages?: unknown[] }).messages)) {
        this.ingestMessagesForContext(ctx, (parsed as { messages: unknown[] }).messages, true);
      } else if ((parsed as { message?: unknown }).message) {
        this.ingestMessagesForContext(ctx, [(parsed as { message: unknown }).message], true);
      } else {
        this.ingestMessagesForContext(ctx, [parsed], true);
      }
    } catch {
      // Ignore non-JSON heartbeat/comment frames
    }
  }

  private schedulePolling(ctx: ConnectionContext, delayMs: number): void {
    if (!this.isCurrentContext(ctx) || !ctx.liveAuthenticated) return;
    this.emitStatus(ctx, "polling");
    if (ctx.pollTimer) clearTimeout(ctx.pollTimer);
    ctx.pollTimer = setTimeout(async () => {
      ctx.pollTimer = null;
      if (!this.isCurrentContext(ctx) || !ctx.liveAuthenticated) return;
      await this.syncHistoryToHead(ctx);
      if (!this.isCurrentContext(ctx) || !ctx.liveAuthenticated) return;
      this.schedulePolling(ctx, this.pollingIntervalMs);
    }, delayMs);
  }

  public disconnect(): void {
    this.closeContext(this.activeContext);
    this.activeContext = null;
    this.epochCounter += 1;
  }
}
