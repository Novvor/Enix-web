import type {
  ConversationProvider,
  ProviderEventCallbacks,
  ProviderMessage,
  ProviderSession,
  SendTurnPayload,
  SendTurnResult,
  WebChatDirection,
  WebChatSender
} from "./types.ts";

export interface NovvorMessagingConfig {
  /** Exact public origin for Menssage Web Chat v1 API (e.g. https://api.menssage.example). */
  apiBaseUrl: string;
  /** Public widget key scoped to the ENIX web channel (NEVER an enterprise/operator API key). */
  widgetKey: string;
  pollingIntervalMs?: number;
  maxHistoryLimit?: number;
  fetchImpl?: typeof fetch;
}

/** Exact Web Chat v1 POST /v1/chat/:widgetKey/sessions response shape. */
interface WebChatSessionResponse {
  visitorId: string;
  token: string;
  resume?: string;
  resumed: boolean;
}

/** Exact Web Chat v1 POST /v1/chat/messages ack shape. */
interface WebChatSendAck {
  messageId: string;
  duplicate?: boolean;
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
  createdAt?: string;
}

function normalizeBaseUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, "");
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
  return { sender: "agent", direction: "outbound", role: "assistant", senderLabel: "Steve" };
}

function parseWebChatMessage(input: unknown): ProviderMessage | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as WebChatMessageRecord;
  const id = String(raw.id ?? raw.messageId ?? "").trim();
  const text = String(raw.text ?? "").trim();
  if (!id && !text) return null;

  const sequence =
    typeof raw.sequence === "number" && Number.isFinite(raw.sequence) ? raw.sequence : undefined;
  const meta = normalizeSenderAndDirection(raw);

  return {
    id: id || `seq-${sequence ?? Date.now()}`,
    clientMessageId: typeof raw.clientMessageId === "string" && raw.clientMessageId.trim()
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

/**
 * Menssage (NOVVOR Messaging) Web Chat v1 Adapter:
 * - POST /v1/chat/:widgetKey/sessions        -> { visitorId, token, resume, resumed } (body `{}` or `{ resume }`)
 * - POST /v1/chat/messages                   -> body `{ text, clientMessageId }` -> ack `{ messageId, duplicate }`
 * - GET  /v1/chat/messages?after=N&limit=50  -> history & polling fallback
 * - GET  /v1/chat/stream?after=N             -> SSE over fetch ReadableStream (Bearer header, never URL token)
 *
 * Strict invariants:
 * 1. Visitor credentials (visitorId, token, resume) live ONLY in memory.
 * 2. On unconfirmed send / 401: attempts resume with `{ resume }` and retries ONLY if
 *    Menssage confirms `resumed === true` AND returns the EXACT SAME `visitorId`.
 *    If the session was lost, NEVER auto-resends into a new conversation — notifies UI (`session_lost`)
 *    so the visitor decides whether to start a new conversation.
 * 3. Reads real `sender` (`customer` | `agent` | `human`) and `direction` (`inbound` | `outbound`).
 *    Maps `human` -> "Equipo ENIX", `agent` -> "Steve".
 * 4. Reconciles optimistic messages by `id` (messageId) and `clientMessageId`, deduplicating via `sequence`.
 * 5. Zero silent fallback to `/api/project-assistant/`. Full AbortController teardown on disconnect().
 */
export class NovvorMessagingProvider implements ConversationProvider {
  public readonly kind = "novvor-messaging" as const;

  private readonly apiBaseUrl: string;
  private readonly widgetKey: string;
  private readonly pollingIntervalMs: number;
  private readonly maxHistoryLimit: number;
  private readonly fetchImpl: typeof fetch;

  // Visitor credentials kept strictly in memory
  private visitorId: string | null = null;
  private visitorToken: string | null = null;
  private resumeToken: string | null = null;
  private lastSequence = 0;
  private liveAuthenticated = false;
  private connected = false;

  // Deduplication & optimistic reconciliation registries
  private readonly seenMessageIds = new Set<string>();
  private readonly clientToServerId = new Map<string, string>();

  // Lifecycle resources
  private callbacks: ProviderEventCallbacks = {};
  private abortController: AbortController | null = null;
  private pollTimer: ReturnType<typeof setTimeout> | null = null;
  private disconnected = false;
  private sessionEpoch = 0;
  private resumeInFlight: Promise<{ ok: boolean; sameConversation: boolean; sessionLost: boolean }> | null = null;

  constructor(config: NovvorMessagingConfig) {
    this.apiBaseUrl = normalizeBaseUrl(config.apiBaseUrl);
    this.widgetKey = config.widgetKey.trim();
    this.pollingIntervalMs = Math.max(1200, config.pollingIntervalMs ?? 3500);
    this.maxHistoryLimit = Math.min(100, Math.max(10, config.maxHistoryLimit ?? 50));
    this.fetchImpl = config.fetchImpl ?? globalThis.fetch.bind(globalThis);
  }

  public get isNovvorMessagingLive(): boolean {
    return this.connected && this.liveAuthenticated && Boolean(this.visitorId) && Boolean(this.visitorToken);
  }

  public getVisitorId(): string | null {
    return this.visitorId;
  }

  public getCurrentSequence(): number {
    return this.lastSequence;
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
      const msg = parseWebChatMessage(raw);
      if (!msg) continue;

      // Advance sequence cursor whenever a higher sequence arrives
      if (typeof msg.sequence === "number" && msg.sequence > this.lastSequence) {
        this.lastSequence = msg.sequence;
      }

      if (msg.clientMessageId) {
        this.clientToServerId.set(msg.clientMessageId, msg.id);
      }

      // Deduplicate already-seen server message IDs (still emit if reconciling a newly arrived sequence)
      if (this.seenMessageIds.has(msg.id)) {
        continue;
      }

      this.seenMessageIds.add(msg.id);
      accepted.push(msg);
      if (emit) {
        this.callbacks.onMessage?.(msg);
      }
    }
    return accepted;
  }

  private async requestSession(
    resume: string | null,
    signal?: AbortSignal
  ): Promise<WebChatSessionResponse> {
    if (!this.apiBaseUrl || !this.widgetKey) {
      throw new Error("Menssage adapter requires apiBaseUrl and widgetKey.");
    }

    const res = await this.fetchImpl(
      `${this.apiBaseUrl}/v1/chat/${encodeURIComponent(this.widgetKey)}/sessions`,
      {
        method: "POST",
        signal,
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify(resume ? { resume } : {})
      }
    );

    if (res.status === 403) {
      this.callbacks.onStatusChange?.("error");
      this.callbacks.onError?.({
        code: "forbidden_origin",
        message: "Origen no autorizado para conectarse al canal de mensajería."
      });
      throw new Error("HTTP 403 forbidden_origin");
    }

    if (res.status === 429) {
      const retryAfterMs = parseRetryAfterMs(res.headers.get("retry-after"));
      this.callbacks.onError?.({
        code: "rate_limited",
        message: "Demasiadas solicitudes al canal de mensajería. Espera unos segundos.",
        retryAfterMs
      });
      throw new Error(`HTTP 429 (retry after ${retryAfterMs}ms)`);
    }

    if (!res.ok) {
      throw new Error(`Failed to open Web Chat v1 session (HTTP ${res.status})`);
    }

    const data = (await res.json()) as Partial<WebChatSessionResponse>;
    const visitorId = typeof data.visitorId === "string" ? data.visitorId.trim() : "";
    const token = typeof data.token === "string" ? data.token.trim() : "";
    if (!visitorId || !token) {
      throw new Error("Invalid Web Chat v1 session response: expected visitorId and token.");
    }

    return {
      visitorId,
      token,
      resume: typeof data.resume === "string" && data.resume.trim() ? data.resume.trim() : undefined,
      resumed: Boolean(data.resumed)
    };
  }

  /**
   * Attempts to recover the SAME conversation after a 401 or transport error.
   * Returns `sameConversation: true` ONLY when Menssage confirms `resumed === true`
   * AND returns the exact same `visitorId`.
   */
  private async attemptSameConversationResume(): Promise<{
    ok: boolean;
    sameConversation: boolean;
    sessionLost: boolean;
  }> {
    if (this.resumeInFlight) return this.resumeInFlight;

    const previousVisitorId = this.visitorId;
    const savedResume = this.resumeToken;
    const epoch = this.sessionEpoch;

    if (!previousVisitorId || !savedResume) {
      this.liveAuthenticated = false;
      this.connected = false;
      this.visitorToken = null;
      return { ok: false, sameConversation: false, sessionLost: true };
    }

    this.resumeInFlight = (async () => {
      try {
        const data = await this.requestSession(savedResume, this.abortController?.signal);
        // Ignore late response if a newer session/disconnect already started
        if (epoch !== this.sessionEpoch) {
          return { ok: false, sameConversation: false, sessionLost: false };
        }
        const sameConversation = data.resumed === true && data.visitorId === previousVisitorId;

        if (!sameConversation) {
          // Session was lost on server (either resumed:false or different visitorId).
          // Do NOT silently switch credentials or resend pending messages into a new conversation!
          this.connected = false;
          this.liveAuthenticated = false;
          this.visitorToken = null;
          this.callbacks.onStatusChange?.("session_lost");
          return { ok: false, sameConversation: false, sessionLost: true };
        }

        this.visitorId = data.visitorId;
        this.visitorToken = data.token;
        if (data.resume) this.resumeToken = data.resume;
        this.liveAuthenticated = true;
        this.connected = true;
        return { ok: true, sameConversation: true, sessionLost: false };
      } catch {
        return { ok: false, sameConversation: false, sessionLost: false };
      } finally {
        this.resumeInFlight = null;
      }
    })();

    return this.resumeInFlight;
  }

  public async connect(callbacks: ProviderEventCallbacks = {}): Promise<ProviderSession> {
    this.stopResources();
    const epoch = ++this.sessionEpoch;
    this.disconnected = false;
    this.callbacks = callbacks;
    this.abortController = new AbortController();

    this.callbacks.onStatusChange?.("connecting");

    const previousVisitorId = this.visitorId;
    const isReopen = Boolean(previousVisitorId);

    // On reopen, we MUST have a resume token to prove same-conversation continuity.
    if (isReopen && !this.resumeToken) {
      this.connected = false;
      this.liveAuthenticated = false;
      this.visitorToken = null;
      this.callbacks.onStatusChange?.("session_lost");
      this.callbacks.onError?.({
        code: "session_lost",
        message: "La sesión anterior expiró. Decide si deseas iniciar una nueva conversación."
      });
      return {
        provider: "novvor-messaging",
        visitorId: previousVisitorId!,
        resumed: false,
        lastSequence: this.lastSequence,
        isNovvorMessagingLive: false
      };
    }

    const data = await this.requestSession(this.resumeToken, this.abortController.signal);

    // Discard late session response if disconnect() or startNewSession() advanced the epoch!
    if (epoch !== this.sessionEpoch) {
      return {
        provider: "novvor-messaging",
        visitorId: this.visitorId || "",
        resumed: false,
        lastSequence: this.lastSequence,
        isNovvorMessagingLive: this.isNovvorMessagingLive
      };
    }

    // Strict identity guard on reopen: MUST confirm resumed:true AND exact same visitorId.
    // Only explicit startNewSession() may start a different conversation.
    if (isReopen && (data.resumed !== true || data.visitorId !== previousVisitorId)) {
      this.connected = false;
      this.liveAuthenticated = false;
      this.visitorToken = null;
      this.callbacks.onStatusChange?.("session_lost");
      this.callbacks.onError?.({
        code: "session_lost",
        message: "No pudimos recuperar la conversación anterior. Puedes iniciar una nueva conversación cuando quieras."
      });
      return {
        provider: "novvor-messaging",
        visitorId: previousVisitorId!,
        resumed: false,
        lastSequence: this.lastSequence,
        isNovvorMessagingLive: false
      };
    }

    this.visitorId = data.visitorId;
    this.visitorToken = data.token;
    if (data.resume) this.resumeToken = data.resume;
    this.liveAuthenticated = true;
    this.connected = true;

    // On resumed session (or reopen), catch up from our last confirmed sequence cursor
    if (data.resumed) {
      await this.fetchHistory(this.lastSequence, this.maxHistoryLimit);
      if (epoch !== this.sessionEpoch) {
        return {
          provider: "novvor-messaging",
          visitorId: this.visitorId || "",
          resumed: false,
          lastSequence: this.lastSequence,
          isNovvorMessagingLive: this.isNovvorMessagingLive
        };
      }
    }

    void this.startStreamOrFallback(this.abortController.signal, epoch);

    return {
      provider: "novvor-messaging",
      visitorId: data.visitorId,
      resumed: data.resumed,
      lastSequence: this.lastSequence,
      isNovvorMessagingLive: true
    };
  }

  /**
   * Explicitly starts a brand-new conversation when the visitor chooses to after `session_lost`.
   */
  public async startNewSession(): Promise<ProviderSession> {
    this.stopResources();
    this.sessionEpoch += 1;
    this.resumeInFlight = null;
    this.visitorId = null;
    this.visitorToken = null;
    this.resumeToken = null;
    this.lastSequence = 0;
    this.liveAuthenticated = false;
    this.connected = false;
    this.seenMessageIds.clear();
    this.clientToServerId.clear();
    return this.connect(this.callbacks);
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
    if (res.status === 401) {
      const recovered = await this.attemptSameConversationResume();
      if (recovered.sameConversation) {
        res = await exec();
      } else if (recovered.sessionLost) {
        this.callbacks.onError?.({
          code: "session_lost",
          message: "Tu sesión anterior expiró. Puedes iniciar una nueva conversación cuando quieras."
        });
        return [];
      }
    }

    if (res.status === 403) {
      this.callbacks.onError?.({
        code: "forbidden_origin",
        message: "Origen no autorizado para leer mensajes."
      });
      return [];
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
      throw new Error(`Web Chat v1 history fetch failed (HTTP ${res.status})`);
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
   * Sends `{ text, clientMessageId }` to `POST /v1/chat/messages` and reads `{ messageId, duplicate }`.
   * On 401: retries ONLY if Menssage resumes the EXACT SAME conversation (`resumed === true` + same `visitorId`).
   * On lost session: never resends into a new conversation; returns `sessionLost: true` so the visitor decides.
   */
  public async sendMessage(payload: SendTurnPayload): Promise<SendTurnResult> {
    if (!this.visitorId || !this.visitorToken) {
      return {
        accepted: false,
        errorCode: "not_connected",
        errorMessage: "La sesión de chat aún no está conectada."
      };
    }

    const exec = () =>
      this.fetchImpl(`${this.apiBaseUrl}/v1/chat/messages`, {
        method: "POST",
        signal: this.abortController?.signal,
        headers: this.authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          text: payload.text,
          clientMessageId: payload.clientMessageId
        })
      });

    let res: Response;
    try {
      res = await exec();
    } catch {
      this.callbacks.onError?.({
        code: "network_error",
        message: "No pudimos confirmar el envío. Tu mensaje se conserva para reintentar.",
        unsentText: payload.text,
        unsentClientMessageId: payload.clientMessageId
      });
      return {
        accepted: false,
        errorCode: "network_error",
        errorMessage: "No pudimos confirmar el envío. Conservamos tu texto para reintentar."
      };
    }

    if (res.status === 401) {
      const recovered = await this.attemptSameConversationResume();
      if (recovered.sameConversation) {
        try {
          res = await exec();
        } catch {
          return {
            accepted: false,
            errorCode: "network_error",
            errorMessage: "Error de red al reintentar el envío."
          };
        }
      } else if (recovered.sessionLost) {
        this.callbacks.onError?.({
          code: "session_lost",
          message: "La conversación anterior se perdió. No reenviamos tu mensaje automáticamente; decide si iniciar una nueva conversación.",
          unsentText: payload.text,
          unsentClientMessageId: payload.clientMessageId
        });
        return {
          accepted: false,
          sessionLost: true,
          errorCode: "session_lost",
          errorMessage: "La sesión anterior se perdió. Decide si deseas iniciar una nueva conversación."
        };
      }
    }

    if (res.status === 403) {
      this.callbacks.onError?.({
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
      this.callbacks.onError?.({
        code: "rate_limited",
        message: "Demasiados mensajes seguidos. Espera unos segundos antes de reintentar.",
        retryAfterMs,
        unsentText: payload.text,
        unsentClientMessageId: payload.clientMessageId
      });
      return {
        accepted: false,
        errorCode: "rate_limited",
        errorMessage: "Espera unos segundos antes de reintentar."
      };
    }

    if (!res.ok) {
      return {
        accepted: false,
        errorCode: "http_error",
        errorMessage: `No pudimos entregar el mensaje (HTTP ${res.status}).`
      };
    }

    const ack = (await res.json().catch(() => null)) as Partial<WebChatSendAck> | null;
    const messageId =
      ack && typeof ack === "object" && typeof ack.messageId === "string" ? ack.messageId.trim() : "";

    // Strict ack validation: a 2xx response missing a valid messageId is treated as an unconfirmed send
    // so the caller retains the same clientMessageId for safe idempotent retry.
    if (!messageId) {
      this.callbacks.onError?.({
        code: "http_error",
        message: "No pudimos confirmar el acuse del mensaje. Conservamos tu envío para reintentar.",
        unsentText: payload.text,
        unsentClientMessageId: payload.clientMessageId
      });
      return {
        accepted: false,
        errorCode: "http_error",
        errorMessage: "Respuesta de acuse incompleta del servidor de mensajería."
      };
    }

    // Associate clientMessageId -> messageId, but DO NOT mark seenMessageIds here:
    // the SSE / history echo must pass through so it confirms the authoritative server `sequence`.
    this.clientToServerId.set(payload.clientMessageId, messageId);

    return {
      accepted: true,
      messageId,
      duplicate: Boolean(ack?.duplicate)
    };
  }

  private async startStreamOrFallback(signal: AbortSignal, epoch: number): Promise<void> {
    if (this.disconnected || signal.aborted || !this.visitorToken || epoch !== this.sessionEpoch) return;
    const streamUrl = `${this.apiBaseUrl}/v1/chat/stream?after=${this.lastSequence}`;

    try {
      const res = await this.fetchImpl(streamUrl, {
        method: "GET",
        signal,
        headers: this.authHeaders({ Accept: "text/event-stream" })
      });

      if (epoch !== this.sessionEpoch) return;

      if (res.status === 401) {
        const recovered = await this.attemptSameConversationResume();
        if (recovered.sameConversation && epoch === this.sessionEpoch) {
          return this.startStreamOrFallback(signal, epoch);
        }
        return;
      }

      if (res.status === 403) {
        this.callbacks.onStatusChange?.("error");
        this.callbacks.onError?.({
          code: "forbidden_origin",
          message: "Origen no autorizado para abrir el stream de mensajería."
        });
        return;
      }

      if (res.status === 429) {
        const delay = parseRetryAfterMs(res.headers.get("retry-after"));
        this.schedulePolling(delay, epoch);
        return;
      }

      if (!res.ok || !res.body) {
        this.schedulePolling(this.pollingIntervalMs, epoch);
        return;
      }

      this.callbacks.onStatusChange?.("streaming");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (!this.disconnected && !signal.aborted && epoch === this.sessionEpoch) {
        const { done, value } = await reader.read();
        if (done || epoch !== this.sessionEpoch) break;
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split(/\r?\n\r?\n/);
        buffer = frames.pop() || "";

        for (const frame of frames) {
          if (epoch !== this.sessionEpoch) return;
          this.handleSseFrame(frame);
        }
      }

      if (!this.disconnected && !signal.aborted && epoch === this.sessionEpoch) {
        this.schedulePolling(this.pollingIntervalMs, epoch);
      }
    } catch {
      if (!this.disconnected && !signal.aborted && epoch === this.sessionEpoch) {
        this.schedulePolling(this.pollingIntervalMs, epoch);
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
      // Ignore non-JSON heartbeat/comment frames
    }
  }

  private schedulePolling(delayMs: number, epoch: number): void {
    if (this.disconnected || this.abortController?.signal.aborted || !this.liveAuthenticated || epoch !== this.sessionEpoch) {
      return;
    }
    this.callbacks.onStatusChange?.("polling");
    if (this.pollTimer) clearTimeout(this.pollTimer);
    this.pollTimer = setTimeout(async () => {
      if (this.disconnected || this.abortController?.signal.aborted || !this.liveAuthenticated || epoch !== this.sessionEpoch) {
        return;
      }
      try {
        await this.fetchHistory(this.lastSequence, this.maxHistoryLimit);
      } catch {
        // Retry gracefully on next poll interval
      }
      if (!this.disconnected && !this.abortController?.signal.aborted && this.liveAuthenticated && epoch === this.sessionEpoch) {
        this.schedulePolling(this.pollingIntervalMs, epoch);
      }
    }, delayMs);
  }

  private stopResources(): void {
    if (this.pollTimer) {
      clearTimeout(this.pollTimer);
      this.pollTimer = null;
    }
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
  }

  public disconnect(): void {
    this.disconnected = true;
    this.connected = false;
    this.sessionEpoch += 1;
    this.resumeInFlight = null;
    this.stopResources();
  }
}
