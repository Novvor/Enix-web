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
 * Preserves 100% of verified production behavior when PUBLIC_STEVE_PROVIDER !== "novvor-messaging".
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
      visitorId: draft.brief.title || "enix-local-session",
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
      sender: m.role === "user" ? "customer" : "agent",
      direction: m.role === "user" ? "inbound" : "outbound",
      role: m.role === "user" ? "user" : "assistant",
      senderLabel: m.role === "user" ? undefined : "Steve",
      text: m.text,
      createdAt: m.createdAt
    }));
  }

  public async sendMessage(payload: SendTurnPayload): Promise<SendTurnResult> {
    const currentDraft = getOrInitDraft();
    const res = await sendCommercialMessage({
      text: payload.text,
      pageId: payload.pageId || "/",
      currentDraft,
      requestId: payload.clientMessageId
    });
    const lastAssistant = [...res.draft.messages].reverse().find((m) => m.role === "assistant");
    const immediateReply: ProviderMessage | undefined = lastAssistant
      ? {
          id: lastAssistant.id,
          sequence: res.draft.messages.length,
          sender: "agent",
          direction: "outbound",
          role: "assistant",
          senderLabel: "Steve",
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
      duplicate: false,
      immediateReply
    };
  }

  public disconnect(): void {
    this.callbacks = {};
  }
}
