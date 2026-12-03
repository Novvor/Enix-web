import type {
  ConversationProvider,
  ProviderEventCallbacks,
  ProviderMessage,
  ProviderSession,
  SendTurnPayload,
  SendTurnResult
} from "./types.ts";

export interface NovvorMessagingConfig {
  /** Public base URL for NOVVOR Messaging Web API (e.g. https://messaging.novvor.example). */
  apiBaseUrl: string;
  /** Public widget key scoped to the ENIX web channel (NEVER an enterprise/operator API key). */
  widgetKey: string;
  /**
   * Storage policy for optional session recoveryToken:
   * - "memory" (default, strictest): never persisted to Web Storage
   * - "sessionStorage": survives tab reload only, cleared when tab closes
   * Note: Visitor Bearer token is ALWAYS kept strictly in memory.
   */
  recoveryStorage?: "memory" | "sessionStorage";
  locale?: "es" | "en";
  pageId?: string;
  pollingIntervalMs?: number;
  maxHistoryLimit?: number;
  fetchImpl?: typeof fetch;
}

interface SessionBootstrapResponse {
  sessionId?: string;
  session_id?: string;
  token?: string;
  accessToken?: string;
  visitorToken?: string;
  recoveryToken?: string;
  recovery_token?: string;
  resumed?: boolean;
  lastSequence?: number;
  last_sequence?: number;
  messages?: unknown[];
}

interface RawMessageRecord {
  id?: string;
  messageId?: string;
  clientMessageId?: string;
  client_message_id?: string;
  sequence?: number;
  seq?: number;
  role?: string;
  senderType?: string;
  sender_type?: string;
  text?: string;
  body?: string;
  content?: string;
  createdAt?: string;
  created_at?: string;
}

const RECOVERY_STORAGE_KEY = "enix:novvor:recovery_v1";

function normalizeBaseUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, "");
}

function normalizeRole(raw: RawMessageRecord): ProviderMessage["role"] {
  const r = String(raw.role || raw.senderType || raw.sender_type || "assistant").toLowerCase();
  if (r === "user" || r === "visitor" || r === "customer") return "user";
  if (r === "operator" || r === "agent_human" || r === "human") return "operator";
  if (r === "system") return "system";
  return "assistant";
}

function parseRawMessage(input: unknown): ProviderMessage | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as RawMessageRecord;
  const text = String(raw.text ?? raw.body ?? raw.content ?? "").trim();
  const id = String(raw.id ?? raw.messageId ?? "").trim();
  if (!text && !id) return null;
  const seqCandidate = typeof raw.sequence === "number" ? raw.sequence : typeof raw.seq === "number" ? raw.seq : undefined;
  return {
    id: id || `seq-${seqCandidate ?? Date.now()}`,
    clientMessageId:
      typeof raw.clientMessageId === "string"
        ? raw.clientMessageId
        : typeof raw.client_message_id === "string"
          ? raw.client_message_id
          : undefined,
    sequence: typeof seqCandidate === "number" && Number.isFinite(seqCandidate) ? seqCandidate : undefined,
    role: normalizeRole(raw),
    text,
    createdAt: String(raw.createdAt || raw.created_at || new Date().toISOString())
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

/**
 * Annex 36 Web Protocol Adapter for NOVVOR Messaging:
 * - POST /v1/chat/:widgetKey/sessions
 * - POST /v1/chat/messages
 * - GET  /v1/chat/messages?after=0&limit=50
 * - GET  /v1/chat/stream?after=<sequence> (via fetch ReadableStream SSE + polling fallback)
 *
 * Security & correctness invariants:
 * - Visitor Bearer token stays strictly in memory (never localStorage / URL query).
 * - Never sends enterprise/operator API keys from the browser.
 * - Deduplicates via monotonic `sequence` + message id + `clientMessageId`.
 * - Never auto-falls back to another AI provider after NOVVOR Messaging accepts a turn.
 * - Full AbortController teardown on disconnect().
 */
export class NovvorMessagingProvider implements ConversationProvider {
  public readonly kind = "novvor-messaging" as const;

  private readonly apiBaseUrl: string;
  private readonly widgetKey: string;
  private readonly recoveryStorage: "memory" | "sessionStorage";
  private readonly locale: "es" | "en";
  private readonly pageId: string;
  private readonly pollingIntervalMs: number;
  private readonly maxHistoryLimit: number;
  private readonly fetchImpl: typeof fetch;

  // Strictly in-memory session & Bearer token
  private visitorToken: string | null = null;
  private recoveryTokenMemory: string | null = null;
  private sessionId: string | null = null;
  private lastSequence = 0;
  private liveAuthenticated = false;

  // Deduplication sets
  private readonly seenIds = new Set<string>();
  private readonly seenClientIds = new Set<string>();

  // Lifecycle & stream/poll resources
  private callbacks: ProviderEventCallbacks = {};
  private abortController: AbortController | null = null;
  private pollTimer: ReturnType<typeof setTimeout> | null = null;
  private disconnected = false;
  private rebootstrapInFlight: Promise<boolean> | null = null;

  constructor(config: NovvorMessagingConfig) {
    this.apiBaseUrl = normalizeBaseUrl(config.apiBaseUrl);
    this.widgetKey = config.widgetKey.trim();
    this.recoveryStorage = config.recoveryStorage ?? "memory";
    this.locale = config.locale ?? "es";
    this.pageId = config.pageId ?? "/";
    this.pollingIntervalMs = Math.max(1200, config.pollingIntervalMs ?? 3500);
    this.maxHistoryLimit = Math.min(100, Math.max(10, config.maxHistoryLimit ?? 50));
    this.fetchImpl = config.fetchImpl ?? globalThis.fetch.bind(globalThis);
  }

  public get isNovvorMessagingLive(): boolean {
    return this.liveAuthenticated && Boolean(this.sessionId) && Boolean(this.visitorToken);
  }

  public getCurrentSequence(): number {
    return this.lastSequence;
  }

  private readRecoveryToken(): string | null {
    if (this.recoveryTokenMemory) return this.recoveryTokenMemory;
    if (this.recoveryStorage === "sessionStorage" && typeof window !== "undefined") {
      try {
        return window.sessionStorage.getItem(RECOVERY_STORAGE_KEY);
      } catch {
        return null;
      }
    }
    return null;
  }

  private writeRecoveryToken(token: string | null): void {
    this.recoveryTokenMemory = token;
    if (this.recoveryStorage === "sessionStorage" && typeof window !== "undefined") {
      try {
        if (token) window.sessionStorage.setItem(RECOVERY_STORAGE_KEY, token);
        else window.sessionStorage.removeItem(RECOVERY_STORAGE_KEY);
      } catch {
        // Ignore private browsing storage errors
      }
    }
  }

  private authHeaders(extra?: Record<string, string>): Record<string, string> {
    const headers: Record<string, string> = {
      Accept: "application/json",
      ...extra
    };
    if (this.visitorToken) {
      headers.Authorization = `Bearer ${this.visitorToken}`;
    }
    return headers;
  }

  private ingestMessages(items: unknown[], emit = true): ProviderMessage[] {
    const accepted: ProviderMessage[] = [];
    for (const raw of items) {
      const msg = parseRawMessage(raw);
      if (!msg) continue;

      if (this.seenIds.has(msg.id)) continue;
      if (msg.clientMessageId && this.seenClientIds.has(msg.clientMessageId) && msg.role === "user") {
        // Still advance sequence cursor if server echoed our user turn
        if (typeof msg.sequence === "number" && msg.sequence > this.lastSequence) {
          this.lastSequence = msg.sequence;
        }
        this.seenIds.add(msg.id);
        continue;
      }
      if (typeof msg.sequence === "number" && msg.sequence <= this.lastSequence && this.seenIds.size > 0) {
        continue;
      }

      this.seenIds.add(msg.id);
      if (msg.clientMessageId) this.seenClientIds.add(msg.clientMessageId);
      if (typeof msg.sequence === "number" && msg.sequence > this.lastSequence) {
        this.lastSequence = msg.sequence;
      }

      accepted.push(msg);
      if (emit) {
        this.callbacks.onMessage?.(msg);
      }
    }
    return accepted;
  }

  private async bootstrapSession(signal?: AbortSignal): Promise<ProviderSession> {
    if (!this.apiBaseUrl || !this.widgetKey) {
      throw new Error("NOVVOR Messaging adapter requires apiBaseUrl and widgetKey.");
    }

    const recoveryToken = this.readRecoveryToken();
    const res = await this.fetchImpl(
      `${this.apiBaseUrl}/v1/chat/${encodeURIComponent(this.widgetKey)}/sessions`,
      {
        method: "POST",
        signal,
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify({
          ...(recoveryToken ? { recoveryToken } : {}),
          locale: this.locale,
          pageId: this.pageId
        })
      }
    );

    if (res.status === 429) {
      const retryAfterMs = parseRetryAfterMs(res.headers.get("retry-after"));
      this.callbacks.onError?.({
        code: "rate_limited",
        message: "El canal de mensajería solicitó esperar unos segundos antes de reconectar.",
        retryAfterMs
      });
      throw new Error(`HTTP 429 (retry after ${retryAfterMs}ms)`);
    }

    if (!res.ok) {
      throw new Error(`Failed to bootstrap NOVVOR Messaging session (HTTP ${res.status})`);
    }

    const data = (await res.json()) as SessionBootstrapResponse;
    const sessionId = String(data.sessionId || data.session_id || "").trim();
    const token = String(data.token || data.accessToken || data.visitorToken || "").trim();
    if (!sessionId || !token) {
      throw new Error("Invalid NOVVOR Messaging session response: missing sessionId or visitor token.");
    }

    this.sessionId = sessionId;
    this.visitorToken = token;
    this.liveAuthenticated = true;

    const nextRecovery = data.recoveryToken || data.recovery_token || null;
    if (typeof nextRecovery === "string" && nextRecovery.trim()) {
      this.writeRecoveryToken(nextRecovery.trim());
    }

    const seq = data.lastSequence ?? data.last_sequence;
    if (typeof seq === "number" && seq > this.lastSequence) {
      this.lastSequence = seq;
    }

    if (Array.isArray(data.messages) && data.messages.length > 0) {
      this.ingestMessages(data.messages, true);
    }

    const resumed = Boolean(data.resumed);
    if (resumed && (!Array.isArray(data.messages) || data.messages.length === 0)) {
      await this.fetchHistory(0, this.maxHistoryLimit);
    }

    return {
      provider: "novvor-messaging",
      sessionId,
      resumed,
      lastSequence: this.lastSequence,
      isNovvorMessagingLive: true
    };
  }

  private async refreshSessionAfter401(): Promise<boolean> {
    if (this.rebootstrapInFlight) return this.rebootstrapInFlight;
    this.visitorToken = null;
    this.liveAuthenticated = false;
    this.rebootstrapInFlight = this.bootstrapSession(this.abortController?.signal)
      .then(() => true)
      .catch(() => false)
      .finally(() => {
        this.rebootstrapInFlight = null;
      });
    return this.rebootstrapInFlight;
  }

  public async connect(callbacks: ProviderEventCallbacks = {}): Promise<ProviderSession> {
    this.disconnect();
    this.disconnected = false;
    this.callbacks = callbacks;
    this.abortController = new AbortController();

    this.callbacks.onStatusChange?.("connecting");
    const session = await this.bootstrapSession(this.abortController.signal);
    void this.startStreamOrFallback(this.abortController.signal);
    return session;
  }

  public async fetchHistory(afterSequence = 0, limit = this.maxHistoryLimit): Promise<ProviderMessage[]> {
    if (!this.visitorToken) return [];
    const safeAfter = Math.max(0, Math.floor(afterSequence));
    const safeLimit = Math.min(100, Math.max(1, Math.floor(limit)));
    const url = `${this.apiBaseUrl}/v1/chat/messages?after=${safeAfter}&limit=${safeLimit}`;

    const exec = () =>
      this.fetchImpl(url, {
        method: "GET",
        signal: this.abortController?.signal,
        headers: this.authHeaders()
      });

    let res = await exec();
    if (res.status === 401 && (await this.refreshSessionAfter401())) {
      res = await exec();
    }
    if (res.status === 429) {
      const retryAfterMs = parseRetryAfterMs(res.headers.get("retry-after"));
      this.callbacks.onError?.({
        code: "rate_limited",
        message: "Límite temporal de lectura alcanzado.",
        retryAfterMs
      });
      return [];
    }
    if (!res.ok) {
      throw new Error(`NOVVOR Messaging history fetch failed (HTTP ${res.status})`);
    }

    const payload = (await res.json()) as { messages?: unknown[]; items?: unknown[] } | unknown[];
    const list = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.messages)
        ? payload.messages
        : Array.isArray(payload?.items)
          ? payload.items
          : [];

    return this.ingestMessages(list, true);
  }

  /**
   * Sends a user turn with a stable idempotent clientMessageId.
   * CRITICAL: Never auto-falls back to ENIX provider once accepted by NOVVOR Messaging.
   */
  public async sendMessage(payload: SendTurnPayload): Promise<SendTurnResult> {
    if (!this.sessionId || !this.visitorToken) {
      return {
        accepted: false,
        errorCode: "not_connected",
        errorMessage: "La sesión de mensajería aún no está inicializada."
      };
    }

    this.seenClientIds.add(payload.clientMessageId);

    const exec = () =>
      this.fetchImpl(`${this.apiBaseUrl}/v1/chat/messages`, {
        method: "POST",
        signal: this.abortController?.signal,
        headers: this.authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          sessionId: this.sessionId,
          clientMessageId: payload.clientMessageId,
          text: payload.text,
          metadata: {
            pageId: payload.pageId,
            ...(payload.metadata || {})
          }
        })
      });

    let res = await exec();
    if (res.status === 401 && (await this.refreshSessionAfter401())) {
      res = await exec();
    }

    if (res.status === 429) {
      const retryAfterMs = parseRetryAfterMs(res.headers.get("retry-after"));
      this.callbacks.onError?.({
        code: "rate_limited",
        message: "Demasiados mensajes seguidos. Espera unos segundos antes de reintentar.",
        retryAfterMs
      });
      return {
        accepted: false,
        errorCode: "rate_limited",
        errorMessage: "Espera unos segundos antes de reenviar tu mensaje."
      };
    }

    if (!res.ok) {
      return {
        accepted: false,
        errorCode: `http_${res.status}`,
        errorMessage: "No pudimos entregar el mensaje al servicio de mensajería."
      };
    }

    const body = (await res.json().catch(() => null)) as {
      id?: string;
      messageId?: string;
      sequence?: number;
      message?: unknown;
    } | null;

    if (body?.message) {
      this.ingestMessages([body.message], false);
    }
    const seq = typeof body?.sequence === "number" ? body.sequence : undefined;
    if (typeof seq === "number" && seq > this.lastSequence) {
      this.lastSequence = seq;
    }
    const msgId = String(body?.id || body?.messageId || payload.clientMessageId);
    this.seenIds.add(msgId);

    return {
      accepted: true,
      messageId: msgId,
      sequence: seq
    };
  }

  private async startStreamOrFallback(signal: AbortSignal): Promise<void> {
    if (this.disconnected || signal.aborted || !this.visitorToken) return;
    const streamUrl = `${this.apiBaseUrl}/v1/chat/stream?after=${this.lastSequence}`;

    try {
      const res = await this.fetchImpl(streamUrl, {
        method: "GET",
        signal,
        headers: this.authHeaders({ Accept: "text/event-stream" })
      });

      if (res.status === 401 && (await this.refreshSessionAfter401())) {
        return this.startStreamOrFallback(signal);
      }

      if (res.status === 429) {
        const delay = parseRetryAfterMs(res.headers.get("retry-after"));
        this.schedulePolling(delay);
        return;
      }

      if (!res.ok || !res.body) {
        this.schedulePolling(this.pollingIntervalMs);
        return;
      }

      this.callbacks.onStatusChange?.("streaming");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (!this.disconnected && !signal.aborted) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split(/\r?\n\r?\n/);
        buffer = frames.pop() || "";

        for (const frame of frames) {
          this.handleSseFrame(frame);
        }
      }

      if (!this.disconnected && !signal.aborted) {
        // Stream closed cleanly by server/proxy -> switch to polling catch-up
        this.schedulePolling(this.pollingIntervalMs);
      }
    } catch {
      if (!this.disconnected && !signal.aborted) {
        this.schedulePolling(this.pollingIntervalMs);
      }
    }
  }

  private handleSseFrame(frame: string): void {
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
        this.ingestMessages((parsed as { messages: unknown[] }).messages, true);
      } else if ((parsed as { message?: unknown }).message) {
        this.ingestMessages([(parsed as { message: unknown }).message], true);
      } else {
        this.ingestMessages([parsed], true);
      }
    } catch {
      // Ignore malformed non-JSON heartbeat frames
    }
  }

  private schedulePolling(delayMs: number): void {
    if (this.disconnected || this.abortController?.signal.aborted) return;
    this.callbacks.onStatusChange?.("polling");
    if (this.pollTimer) clearTimeout(this.pollTimer);
    this.pollTimer = setTimeout(async () => {
      if (this.disconnected || this.abortController?.signal.aborted) return;
      try {
        await this.fetchHistory(this.lastSequence, this.maxHistoryLimit);
      } catch {
        // Keep polling gracefully on transient hiccups
      }
      if (!this.disconnected && !this.abortController?.signal.aborted) {
        this.schedulePolling(this.pollingIntervalMs);
      }
    }, delayMs);
  }

  public disconnect(): void {
    this.disconnected = true;
    if (this.pollTimer) {
      clearTimeout(this.pollTimer);
      this.pollTimer = null;
    }
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
  }
}
