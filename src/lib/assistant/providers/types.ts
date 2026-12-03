/**
 * ENIX Studio — Decoupled Conversational Provider Contract (Annex 36)
 * Keeps Steve UI completely independent of whether turns execute against
 * ENIX's audited server backend or NOVVOR Messaging Web Chat.
 */

export type SteveProviderKind = "enix" | "novvor-messaging";

export interface ProviderMessage {
  id: string;
  clientMessageId?: string;
  sequence?: number;
  role: "user" | "assistant" | "operator" | "system";
  text: string;
  createdAt: string;
}

export interface ProviderSession {
  provider: SteveProviderKind;
  sessionId: string;
  resumed: boolean;
  lastSequence: number;
  /** True ONLY when an authenticated NOVVOR Messaging session is verified live. */
  isNovvorMessagingLive: boolean;
}

export interface ProviderEventCallbacks {
  onMessage?: (message: ProviderMessage) => void;
  onStatusChange?: (status: "idle" | "connecting" | "streaming" | "polling" | "reconnecting" | "error") => void;
  onError?: (error: { code: string; message: string; retryAfterMs?: number }) => void;
}

export interface SendTurnPayload {
  text: string;
  clientMessageId: string;
  pageId: string;
  metadata?: Record<string, string | number | boolean>;
}

export interface SendTurnResult {
  accepted: boolean;
  messageId?: string;
  sequence?: number;
  /** Immediate reply when provider responds synchronously (e.g. ENIX provider). */
  immediateReply?: ProviderMessage;
  errorCode?: string;
  errorMessage?: string;
}

export interface ConversationProvider {
  readonly kind: SteveProviderKind;
  readonly isNovvorMessagingLive: boolean;
  connect(callbacks?: ProviderEventCallbacks): Promise<ProviderSession>;
  sendMessage(payload: SendTurnPayload): Promise<SendTurnResult>;
  fetchHistory(afterSequence?: number, limit?: number): Promise<ProviderMessage[]>;
  disconnect(): void;
}
