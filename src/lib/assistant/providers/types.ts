/**
 * ENIX Studio — Decoupled Conversational Provider Contract (Annex 36 / Web Chat v1)
 * Keeps Steve UI independent of whether turns execute against ENIX's server backend
 * or Menssage (NOVVOR Messaging) Web Chat v1.
 */

export type SteveProviderKind = "enix" | "novvor-messaging";

/** Real Web Chat v1 sender values. */
export type WebChatSender = "customer" | "agent" | "human" | "system" | "api";
export type WebChatDirection = "inbound" | "outbound";

export type SendItemStatus = "queued" | "sending" | "slow" | "confirmed" | "uncertain";

export interface ProviderMessage {
  id: string;
  clientMessageId?: string;
  sequence?: number;
  sender: WebChatSender;
  direction: WebChatDirection;
  /** UI role derived from sender/direction */
  role: "user" | "assistant" | "operator" | "system";
  /** Display label for incoming messages ("Steve" for agent, "Equipo ENIX" for human) */
  senderLabel?: string;
  text: string;
  createdAt: string;
  /** True while optimistic send awaits server ack */
  pending?: boolean;
  /** Delivery lifecycle state for client-originated messages */
  sendState?: SendItemStatus;
}

export interface ProviderSession {
  provider: SteveProviderKind;
  visitorId: string;
  resumed: boolean;
  lastSequence: number;
  /** True ONLY when an authenticated Menssage Web Chat v1 session is verified live. */
  isNovvorMessagingLive: boolean;
  /** True when this result came from a superseded/closed ConnectionContext and was discarded. */
  stale?: boolean;
  /** Optional public widget configuration returned by Web Chat v1 sessions endpoint. */
  widget?: Record<string, unknown>;
}

export interface ProviderErrorEvent {
  code:
    | "rate_limited"
    | "session_lost"
    | "forbidden_origin"
    | "network_error"
    | "http_error"
    | "invalid_origin"
    | "invalid_payload";
  message: string;
  retryAfterMs?: number;
  /** Preserved text & clientMessageId when an unconfirmed send cannot auto-retry safely. */
  unsentText?: string;
  unsentClientMessageId?: string;
}

export type ProviderConnectionStatus =
  | "idle"
  | "connecting"
  | "streaming"
  | "polling"
  | "reconnecting"
  | "session_lost"
  | "error";

export interface ProviderEventCallbacks {
  onMessage?: (message: ProviderMessage) => void;
  onStatusChange?: (status: ProviderConnectionStatus) => void;
  onError?: (error: ProviderErrorEvent) => void;
}

export interface SendTurnPayload {
  text: string;
  clientMessageId: string;
  pageId?: string;
}

export interface SendTurnResult {
  accepted: boolean;
  messageId?: string;
  duplicate?: boolean;
  /** True when the send resolved after the owning ConnectionContext was closed/replaced. */
  stale?: boolean;
  /** Immediate reply when provider responds synchronously (e.g. ENIX provider). */
  immediateReply?: ProviderMessage;
  errorCode?: ProviderErrorEvent["code"] | "not_connected" | "stale_context";
  errorMessage?: string;
  retryAfterMs?: number;
  sessionLost?: boolean;
}

export interface ConversationProvider {
  readonly kind: SteveProviderKind;
  readonly isNovvorMessagingLive: boolean;
  connect(callbacks?: ProviderEventCallbacks): Promise<ProviderSession>;
  sendMessage(payload: SendTurnPayload): Promise<SendTurnResult>;
  fetchHistory(afterSequence?: number, limit?: number): Promise<ProviderMessage[]>;
  /** Explicit user-initiated reset after a lost session (starts a fresh conversation). */
  startNewSession?(): Promise<ProviderSession>;
  disconnect(): void;
}
