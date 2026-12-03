import type {
  ConversationProvider,
  ProviderEventCallbacks,
  ProviderMessage,
  ProviderSession,
  SendTurnPayload,
  SendTurnResult
} from "./types.ts";
import { getOrInitDraft, sendCommercialMessage } from "../../project/assistant-client.ts";

/**
 * Default active ENIX Studio provider backed by /api/project-assistant/.
 * Preserves 100% of verified production behavior, server-authoritative history,
 * atomic budget limits, and local guided fallback.
 */
export class EnixStudioProvider implements ConversationProvider {
  public readonly kind = "enix" as const;
  public readonly isNovvorMessagingLive = false;

  private callbacks: ProviderEventCallbacks = {};

  public async connect(callbacks: ProviderEventCallbacks = {}): Promise<ProviderSession> {
    this.callbacks = callbacks;
    this.callbacks.onStatusChange?.("idle");
    const draft = getOrInitDraft();
    return {
      provider: "enix",
      sessionId: draft.brief.title || "enix-local-session",
      resumed: draft.messages.length > 0,
      lastSequence: draft.messages.length,
      isNovvorMessagingLive: false
    };
  }

  public async fetchHistory(): Promise<ProviderMessage[]> {
    const draft = getOrInitDraft();
    return draft.messages.map((m, index) => ({
      id: m.id,
      sequence: index + 1,
      role: m.role === "user" ? "user" : "assistant",
      text: m.text,
      createdAt: m.createdAt
    }));
  }

  public async sendMessage(payload: SendTurnPayload): Promise<SendTurnResult> {
    const currentDraft = getOrInitDraft();
    const res = await sendCommercialMessage({
      text: payload.text,
      pageId: payload.pageId,
      currentDraft,
      requestId: payload.clientMessageId
    });
    const lastAssistant = [...res.draft.messages].reverse().find((m) => m.role === "assistant");
    const immediateReply: ProviderMessage | undefined = lastAssistant
      ? {
          id: lastAssistant.id,
          sequence: res.draft.messages.length,
          role: "assistant",
          text: lastAssistant.text,
          createdAt: lastAssistant.createdAt
        }
      : undefined;

    if (immediateReply) {
      this.callbacks.onMessage?.(immediateReply);
    }

    return {
      accepted: true,
      messageId: payload.clientMessageId,
      sequence: res.draft.messages.length,
      immediateReply
    };
  }

  public disconnect(): void {
    this.callbacks = {};
  }
}
