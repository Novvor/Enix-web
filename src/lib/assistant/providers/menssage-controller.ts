import {
  MAX_WEBCHAT_MESSAGE_LENGTH,
  NovvorMessagingProvider,
  type NovvorMessagingConfig
} from "./novvor-messaging-provider.ts";
import {
  reconcileIncomingMessage,
  reconcileSendAck,
  updateMessageSendState
} from "./reconcile.ts";
import type {
  ProviderConnectionStatus,
  ProviderMessage,
  ProviderSession,
  SendItemStatus,
  SendTurnResult
} from "./types.ts";

export interface QueuedSendItem {
  clientMessageId: string;
  text: string;
  status: SendItemStatus;
  ownerEpoch: number;
  conversationGeneration: number;
  ownerVisitorId: string | null;
  serverMessageId?: string;
  inFlight: boolean;
  createdAt: string;
  errorMessage?: string;
}

export interface MenssageControllerSnapshot {
  status: ProviderConnectionStatus;
  isLive: boolean;
  visitorId: string | null;
  lastSequence: number;
  messages: ProviderMessage[];
  items: QueuedSendItem[];
  isSending: boolean;
  error: string | null;
  preservedDraft: string | null;
}

export interface SubmitSendOptions {
  text: string;
  pageId?: string;
  /** Identifies the UI surface (e.g. "hero" or "drawer") to deduplicate rapid Enter/CTA clicks on the same pending send. */
  surfaceId?: string;
}

export interface SubmitSendResult extends SendTurnResult {
  clientMessageId?: string;
}

export interface MenssageControllerOptions {
  provider: NovvorMessagingProvider;
  slowThresholdMs?: number;
  makeId?: () => string;
}

type SnapshotListener = () => void;

function defaultMakeId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `cm_${crypto.randomUUID()}`;
  }
  return `cm_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Single reusable controller for Menssage Web Chat v1 shared across Hero, embedded chat,
 * and floating drawer on the same page.
 *
 * Owns:
 * - Active session lifecycle & epoch isolation
 * - Transcript reconciliation (ACK->SSE and SSE->ACK, strictly by server id / clientMessageId)
 * - Sequential send queue with per-item clientMessageId, status (queued/sending/slow/confirmed/uncertain),
 *   at-most-one active request per item, and zero auto-resends across cancelled/new sessions.
 */
export class MenssageChatController {
  private readonly provider: NovvorMessagingProvider;
  private readonly slowThresholdMs: number;
  private readonly makeId: () => string;

  private status: ProviderConnectionStatus = "idle";
  private isLive = false;
  private visitorId: string | null = null;
  private lastSequence = 0;
  private messages: ProviderMessage[] = [];
  private items: QueuedSendItem[] = [];
  private error: string | null = null;
  private preservedDraft: string | null = null;

  private controllerEpoch = 0;
  /** Incremented ONLY on startNewConversation(); stays constant across close() + reopen of the SAME visitor. */
  private conversationGeneration = 0;
  private drainQueue: Array<{
    clientMessageId: string;
    pageId?: string;
    ownerEpoch: number;
    resolve: (res: SubmitSendResult) => void;
  }> = [];
  private draining = false;
  private openPromise: Promise<ProviderSession | null> | null = null;

  // Deduplicates double Enter / CTA presses on the same surface while a send is still pending
  private readonly surfaceActiveOp = new Map<
    string,
    { clientMessageId: string; epoch: number; promise: Promise<SubmitSendResult> }
  >();
  private readonly slowTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly listeners = new Set<SnapshotListener>();
  private cachedSnapshot: MenssageControllerSnapshot;

  constructor(options: MenssageControllerOptions) {
    this.provider = options.provider;
    this.slowThresholdMs = Math.max(50, options.slowThresholdMs ?? 15_000);
    this.makeId = options.makeId ?? defaultMakeId;
    this.cachedSnapshot = this.buildSnapshot();
  }

  public getSnapshot(): MenssageControllerSnapshot {
    return this.cachedSnapshot;
  }

  public subscribe(listener: SnapshotListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private buildSnapshot(): MenssageControllerSnapshot {
    const isSending = this.items.some(
      (item) => item.status === "queued" || item.status === "sending" || item.status === "slow"
    );
    return {
      status: this.status,
      isLive: this.isLive,
      visitorId: this.visitorId,
      lastSequence: this.lastSequence,
      messages: this.messages,
      items: this.items,
      isSending,
      error: this.error,
      preservedDraft: this.preservedDraft
    };
  }

  private emitChange(): void {
    this.cachedSnapshot = this.buildSnapshot();
    for (const listener of this.listeners) {
      listener();
    }
  }

  private clearSlowTimer(clientMessageId: string): void {
    const t = this.slowTimers.get(clientMessageId);
    if (t) {
      clearTimeout(t);
      this.slowTimers.delete(clientMessageId);
    }
  }

  private clearAllSlowTimers(): void {
    for (const t of this.slowTimers.values()) {
      clearTimeout(t);
    }
    this.slowTimers.clear();
  }

  private cancelPendingQueueForEpoch(reason: "closed" | "session_lost" | "new_session"): void {
    // Also preserve draft for any queued item currently awaiting bootstrap (already shifted off drainQueue)
    if (!this.preservedDraft) {
      const awaitingBootstrap = this.items.find((i) => i.status === "queued");
      if (awaitingBootstrap) {
        this.preservedDraft = awaitingBootstrap.text;
      }
    }
    const pending = this.drainQueue.splice(0, this.drainQueue.length);
    for (const job of pending) {
      const item = this.items.find((i) => i.clientMessageId === job.clientMessageId);
      if (item && !this.preservedDraft) {
        this.preservedDraft = item.text;
      }
      if (reason === "closed" || reason === "new_session") {
        // Remove unsent queued bubbles so they never auto-send in a future context
        this.messages = this.messages.filter((m) => m.clientMessageId !== job.clientMessageId);
        this.items = this.items.filter((i) => i.clientMessageId !== job.clientMessageId);
      } else {
        this.setItemStatus(job.clientMessageId, "uncertain");
      }
      job.resolve({
        accepted: false,
        clientMessageId: job.clientMessageId,
        stale: reason !== "session_lost",
        sessionLost: reason === "session_lost",
        errorCode: reason === "session_lost" ? "session_lost" : "stale_context"
      });
    }
    this.surfaceActiveOp.clear();
  }

  private setItemStatus(
    clientMessageId: string,
    status: SendItemStatus,
    extra?: Partial<Pick<QueuedSendItem, "inFlight" | "serverMessageId" | "errorMessage" | "ownerVisitorId">>
  ): void {
    this.items = this.items.map((item) =>
      item.clientMessageId === clientMessageId
        ? { ...item, status, ...extra }
        : item
    );
    this.messages = updateMessageSendState(this.messages, clientMessageId, status);
  }

  public clearPreservedDraft(): void {
    if (this.preservedDraft !== null) {
      this.preservedDraft = null;
      this.emitChange();
    }
  }

  private buildProviderCallbacks(opEpoch: number) {
    return {
      onMessage: (incoming: ProviderMessage) => {
        if (opEpoch !== this.controllerEpoch) return;
        this.messages = reconcileIncomingMessage(this.messages, incoming);
        this.lastSequence = this.provider.getCurrentSequence();
        this.emitChange();
      },
      onStatusChange: (st: ProviderConnectionStatus) => {
        if (opEpoch !== this.controllerEpoch) return;
        this.status = st;
        if (st === "session_lost" || st === "error") {
          this.isLive = false;
        }
        if (st === "session_lost") {
          this.cancelPendingQueueForEpoch("session_lost");
        }
        this.emitChange();
      },
      onError: (err: { code: string; message: string; unsentText?: string }) => {
        if (opEpoch !== this.controllerEpoch) return;
        this.error = err.message;
        if (err.code === "session_lost") {
          this.status = "session_lost";
          this.isLive = false;
          if (err.unsentText) {
            this.preservedDraft = err.unsentText;
          }
          this.cancelPendingQueueForEpoch("session_lost");
        }
        this.emitChange();
      }
    };
  }

  /**
   * Opens or reopens the active Menssage Web Chat v1 session.
   * Shares concurrent open calls within the same controller epoch.
   */
  public async open(): Promise<ProviderSession | null> {
    if (this.provider.isNovvorMessagingLive) {
      this.isLive = true;
      this.visitorId = this.provider.getVisitorId();
      this.lastSequence = this.provider.getCurrentSequence();
      this.emitChange();
      return {
        provider: "novvor-messaging",
        visitorId: this.visitorId || "",
        resumed: true,
        lastSequence: this.lastSequence,
        isNovvorMessagingLive: true
      };
    }

    if (this.openPromise) {
      return this.openPromise;
    }

    const opEpoch = this.controllerEpoch;
    this.error = null;
    this.status = "connecting";
    this.emitChange();

    const promise = (async (): Promise<ProviderSession | null> => {
      try {
        const session = await this.provider.connect(this.buildProviderCallbacks(opEpoch));

        if (opEpoch !== this.controllerEpoch || session.stale) {
          return null;
        }

        this.isLive = session.isNovvorMessagingLive;
        if (session.visitorId) {
          this.visitorId = session.visitorId;
        }
        this.lastSequence = this.provider.getCurrentSequence();
        this.emitChange();
        return session;
      } catch (e) {
        if (opEpoch !== this.controllerEpoch) return null;
        this.isLive = false;
        this.status = "error";
        this.error =
          e instanceof Error && e.message.includes("403")
            ? "Origen no autorizado para conectarse al canal de mensajería."
            : e instanceof Error
              ? e.message
              : "No pudimos conectar con el canal de mensajería.";
        this.emitChange();
        return null;
      }
    })();

    this.openPromise = promise;
    void promise.finally(() => {
      if (this.openPromise === promise) {
        this.openPromise = null;
      }
    });
    return promise;
  }

  /**
   * Closes the active transport while preserving visitorId/cursor in memory for reopen.
   * Cancels any unsent queued items (preserving draft text) so they never auto-send later.
   */
  public close(): void {
    this.controllerEpoch += 1;
    this.openPromise = null;
    this.clearAllSlowTimers();
    this.provider.disconnect();
    this.isLive = false;
    if (this.status !== "session_lost") {
      this.status = "idle";
    }
    // Any item that was already in flight when the drawer closed becomes uncertain
    // so the user can retry it with its original clientMessageId after reopening.
    for (const item of this.items) {
      if (item.inFlight || item.status === "sending" || item.status === "slow") {
        this.setItemStatus(item.clientMessageId, "uncertain", { inFlight: false });
      }
    }
    this.cancelPendingQueueForEpoch("closed");
    this.emitChange();
  }

  /**
   * Explicit user action ("Iniciar nueva conversación"):
   * Resets transcript, cursor, queue, and all previous items, and opens a fresh visitor session.
   * NEVER resends any previous text automatically.
   */
  public async startNewConversation(): Promise<ProviderSession | null> {
    this.controllerEpoch += 1;
    this.conversationGeneration += 1;
    const opEpoch = this.controllerEpoch;
    this.openPromise = null;
    this.clearAllSlowTimers();
    this.cancelPendingQueueForEpoch("new_session");

    this.messages = [];
    this.items = [];
    this.error = null;
    this.isLive = false;
    this.visitorId = null;
    this.lastSequence = 0;
    this.status = "connecting";
    this.emitChange();

    try {
      const session = await this.provider.startNewSession(this.buildProviderCallbacks(opEpoch));
      if (opEpoch !== this.controllerEpoch || session.stale) {
        return null;
      }
      this.isLive = session.isNovvorMessagingLive;
      if (session.visitorId) {
        this.visitorId = session.visitorId;
      }
      this.lastSequence = this.provider.getCurrentSequence();
      this.emitChange();
      return session;
    } catch (e) {
      if (opEpoch !== this.controllerEpoch) return null;
      this.isLive = false;
      this.status = "error";
      this.error = e instanceof Error ? e.message : "No pudimos iniciar una nueva conversación.";
      this.emitChange();
      return null;
    }
  }

  /**
   * Submits a new message from any surface (Hero, embedded drawer, floating drawer).
   * - Assigns clientMessageId upon queue acceptance.
   * - Deduplicates rapid Enter/CTA presses on the same surface while that send is pending.
   * - Waits without firing POST if bootstrap is still opening; cancels cleanly if context changes.
   */
  public submit(options: SubmitSendOptions): Promise<SubmitSendResult> {
    const text = options.text.trim();
    if (!text) {
      return Promise.resolve({ accepted: false, errorCode: "invalid_payload" });
    }
    if (text.length > MAX_WEBCHAT_MESSAGE_LENGTH) {
      const msg = `El mensaje supera el máximo de ${MAX_WEBCHAT_MESSAGE_LENGTH} caracteres.`;
      this.error = msg;
      this.emitChange();
      return Promise.resolve({ accepted: false, errorCode: "invalid_payload", errorMessage: msg });
    }
    if (this.status === "session_lost") {
      this.preservedDraft = text;
      this.emitChange();
      return Promise.resolve({
        accepted: false,
        sessionLost: true,
        errorCode: "session_lost",
        errorMessage: "La sesión anterior expiró. Inicia una nueva conversación para enviar."
      });
    }

    const opEpoch = this.controllerEpoch;

    // Double-action guard: pressing Enter or clicking CTA for the SAME pending text on this surface
    // preserves the EXACT same operation & clientMessageId.
    // A DIFFERENT message typed while the first is still pending is enqueued normally!
    if (options.surfaceId) {
      const existingOp = this.surfaceActiveOp.get(options.surfaceId);
      if (existingOp && existingOp.epoch === opEpoch) {
        const existingItem = this.items.find((i) => i.clientMessageId === existingOp.clientMessageId);
        if (
          existingItem &&
          existingItem.text === text &&
          (existingItem.status === "queued" ||
            existingItem.status === "sending" ||
            existingItem.status === "slow")
        ) {
          return existingOp.promise;
        }
      }
    }

    const clientMessageId = this.makeId();
    const nowIso = new Date().toISOString();

    const newItem: QueuedSendItem = {
      clientMessageId,
      text,
      status: "queued",
      ownerEpoch: opEpoch,
      conversationGeneration: this.conversationGeneration,
      ownerVisitorId: this.visitorId,
      inFlight: false,
      createdAt: nowIso
    };

    const optimistic: ProviderMessage = {
      id: clientMessageId,
      clientMessageId,
      sender: "customer",
      direction: "inbound",
      role: "user",
      text,
      createdAt: nowIso,
      pending: true,
      sendState: "queued"
    };

    this.error = null;
    this.items = [...this.items, newItem];
    this.messages = [...this.messages, optimistic];
    this.emitChange();

    const promise = new Promise<SubmitSendResult>((resolve) => {
      this.drainQueue.push({
        clientMessageId,
        pageId: options.pageId,
        ownerEpoch: opEpoch,
        resolve
      });
      void this.drain();
    }).finally(() => {
      if (options.surfaceId) {
        const active = this.surfaceActiveOp.get(options.surfaceId);
        if (active && active.clientMessageId === clientMessageId) {
          this.surfaceActiveOp.delete(options.surfaceId);
        }
      }
    });

    if (options.surfaceId) {
      this.surfaceActiveOp.set(options.surfaceId, { clientMessageId, epoch: opEpoch, promise });
    }

    return promise;
  }

  /**
   * Explicitly retries an uncertain item by its exact `clientMessageId`.
   * Enforces AT MOST ONE active request per item and preserves the exact same `clientMessageId`.
   */
  public retryItem(clientMessageId: string, pageId?: string): Promise<SubmitSendResult> {
    if (this.status === "session_lost") {
      return Promise.resolve({
        accepted: false,
        clientMessageId,
        sessionLost: true,
        errorCode: "session_lost",
        errorMessage: "La sesión anterior expiró. Inicia una nueva conversación."
      });
    }

    const item = this.items.find((i) => i.clientMessageId === clientMessageId);
    const sameConversation =
      Boolean(item) &&
      item!.conversationGeneration === this.conversationGeneration &&
      (!item!.ownerVisitorId || !this.visitorId || item!.ownerVisitorId === this.visitorId);

    if (!item || !sameConversation) {
      return Promise.resolve({ accepted: false, clientMessageId, stale: true, errorCode: "stale_context" });
    }
    if (item.status === "confirmed") {
      return Promise.resolve({
        accepted: true,
        clientMessageId,
        messageId: item.serverMessageId,
        duplicate: true
      });
    }
    // Enforce at most 1 active request per item
    if (item.inFlight || item.status === "queued" || item.status === "sending" || item.status === "slow") {
      return Promise.resolve({
        accepted: false,
        clientMessageId,
        errorCode: "http_error",
        errorMessage: "El envío ya está en curso."
      });
    }

    // Bind retry to the active controllerEpoch of this SAME conversation (works after close + reopen!)
    const activeEpoch = this.controllerEpoch;
    this.error = null;
    this.items = this.items.map((i) =>
      i.clientMessageId === clientMessageId
        ? { ...i, ownerEpoch: activeEpoch, status: "queued", errorMessage: undefined }
        : i
    );
    this.messages = updateMessageSendState(this.messages, clientMessageId, "queued");
    this.emitChange();

    return new Promise<SubmitSendResult>((resolve) => {
      this.drainQueue.push({
        clientMessageId,
        pageId,
        ownerEpoch: activeEpoch,
        resolve
      });
      void this.drain();
    });
  }

  private async drain(): Promise<void> {
    if (this.draining) return;
    this.draining = true;
    try {
      while (this.drainQueue.length > 0) {
        const job = this.drainQueue.shift()!;
        const result = await this.executeJob(job.clientMessageId, job.ownerEpoch, job.pageId);
        job.resolve(result);
        if (this.status === "session_lost") {
          this.cancelPendingQueueForEpoch("session_lost");
          break;
        }
      }
    } finally {
      this.draining = false;
      if (this.drainQueue.length > 0 && this.status !== "session_lost") {
        void this.drain();
      }
    }
  }

  private async executeJob(
    clientMessageId: string,
    ownerEpoch: number,
    pageId?: string
  ): Promise<SubmitSendResult> {
    if (ownerEpoch !== this.controllerEpoch) {
      return { accepted: false, clientMessageId, stale: true, errorCode: "stale_context" };
    }

    const currentItem = this.items.find((i) => i.clientMessageId === clientMessageId);
    if (!currentItem) {
      return { accepted: false, clientMessageId, stale: true, errorCode: "stale_context" };
    }

    // Wait for session bootstrap if not yet connected — ZERO POSTs before session is open!
    if (!this.provider.isNovvorMessagingLive) {
      const session = await this.open();
      // If context was cancelled/replaced while waiting for bootstrap, preserve draft & do NOT send!
      if (ownerEpoch !== this.controllerEpoch || !session || !session.isNovvorMessagingLive || session.stale) {
        if (ownerEpoch === this.controllerEpoch) {
          this.preservedDraft = currentItem.text;
          this.setItemStatus(clientMessageId, "uncertain", {
            inFlight: false,
            errorMessage: this.error || "No pudimos conectar con el canal de mensajería."
          });
          this.emitChange();
        }
        return {
          accepted: false,
          clientMessageId,
          stale: ownerEpoch !== this.controllerEpoch,
          sessionLost: this.status === "session_lost",
          errorCode: this.status === "session_lost" ? "session_lost" : "not_connected"
        };
      }
    }

    if (ownerEpoch !== this.controllerEpoch) {
      return { accepted: false, clientMessageId, stale: true, errorCode: "stale_context" };
    }

    const activeVisitorId = this.provider.getVisitorId();
    // If item was already bound to a specific visitor, ensure it never crosses to another visitor
    if (currentItem.ownerVisitorId && activeVisitorId && currentItem.ownerVisitorId !== activeVisitorId) {
      return { accepted: false, clientMessageId, stale: true, errorCode: "stale_context" };
    }

    this.setItemStatus(clientMessageId, "sending", {
      inFlight: true,
      ownerVisitorId: activeVisitorId,
      errorMessage: undefined
    });
    this.emitChange();

    // Mark as "slow" after slowThresholdMs (default 15s) while retaining full ownership of the request
    this.clearSlowTimer(clientMessageId);
    const slowTimer = setTimeout(() => {
      if (ownerEpoch !== this.controllerEpoch) return;
      const target = this.items.find((i) => i.clientMessageId === clientMessageId);
      if (target && target.inFlight && target.status === "sending") {
        this.setItemStatus(clientMessageId, "slow");
        this.emitChange();
      }
    }, this.slowThresholdMs);
    this.slowTimers.set(clientMessageId, slowTimer);

    const res = await this.provider.sendMessage({
      text: currentItem.text,
      clientMessageId,
      pageId
    });

    this.clearSlowTimer(clientMessageId);

    // Discard late send completion if epoch changed while in flight!
    if (res.stale || ownerEpoch !== this.controllerEpoch) {
      return { accepted: false, clientMessageId, stale: true, errorCode: "stale_context" };
    }

    if (res.accepted && res.messageId) {
      this.items = this.items.map((item) =>
        item.clientMessageId === clientMessageId
          ? {
              ...item,
              status: "confirmed",
              inFlight: false,
              serverMessageId: res.messageId,
              errorMessage: undefined
            }
          : item
      );
      this.messages = reconcileSendAck(this.messages, clientMessageId, res.messageId);
      this.emitChange();
      return {
        ...res,
        clientMessageId
      };
    }

    // Unconfirmed send: mark ONLY this item as "uncertain" preserving its exact clientMessageId!
    this.setItemStatus(clientMessageId, "uncertain", {
      inFlight: false,
      errorMessage: res.errorMessage || "No pudimos confirmar el envío."
    });
    if (res.sessionLost) {
      this.status = "session_lost";
      this.isLive = false;
      this.preservedDraft = currentItem.text;
    }
    this.error = res.errorMessage || "No pudimos confirmar el envío.";
    this.emitChange();

    return {
      ...res,
      clientMessageId
    };
  }
}

// Shared per-page controller registry so Home Hero + embedded/floating SteveLiveDrawer
// operate on the EXACT SAME MenssageChatController instance.
const sharedControllers = new Map<string, MenssageChatController>();

export function getSharedMenssageController(
  config: Pick<NovvorMessagingConfig, "apiBaseUrl" | "widgetKey"> & Partial<NovvorMessagingConfig>
): MenssageChatController {
  const key = `${config.apiBaseUrl.trim()}::${config.widgetKey.trim()}`;
  let existing = sharedControllers.get(key);
  if (!existing) {
    const provider = new NovvorMessagingProvider({
      apiBaseUrl: config.apiBaseUrl,
      widgetKey: config.widgetKey,
      pollingIntervalMs: config.pollingIntervalMs,
      reconnectDelayMs: config.reconnectDelayMs,
      maxHistoryLimit: config.maxHistoryLimit,
      fetchImpl: config.fetchImpl
    });
    existing = new MenssageChatController({ provider });
    sharedControllers.set(key, existing);
  }
  return existing;
}

export function resetSharedMenssageControllersForTests(): void {
  for (const ctrl of sharedControllers.values()) {
    ctrl.close();
  }
  sharedControllers.clear();
}
