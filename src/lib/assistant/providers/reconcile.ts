import type { ProviderMessage, SendItemStatus } from "./types.ts";

/**
 * Reconciles an incoming confirmed message (from SSE or GET /v1/chat/messages)
 * against the visible message list (which may contain optimistic client messages).
 *
 * Strict identity rules:
 * - Matches ONLY by server `id` (or explicit `clientMessageId` if present).
 * - NEVER infers identity by text similarity (an unlinked echo does not resolve an uncertain send).
 * - Orders confirmed messages strictly by their authoritative server `sequence`.
 */
export function reconcileIncomingMessage(
  current: ProviderMessage[],
  incoming: ProviderMessage
): ProviderMessage[] {
  const existingIdx = current.findIndex(
    (m) =>
      m.id === incoming.id ||
      (Boolean(incoming.clientMessageId) && m.clientMessageId === incoming.clientMessageId)
  );

  if (existingIdx >= 0) {
    const prev = current[existingIdx];
    const merged: ProviderMessage = {
      ...prev,
      ...incoming,
      clientMessageId: incoming.clientMessageId || prev.clientMessageId,
      sequence: typeof incoming.sequence === "number" ? incoming.sequence : prev.sequence,
      pending: false,
      sendState: "confirmed"
    };
    const next = [...current];
    next[existingIdx] = merged;
    return sortByAuthoritativeSequence(next);
  }

  return sortByAuthoritativeSequence([
    ...current,
    { ...incoming, pending: false, sendState: "confirmed" }
  ]);
}

/**
 * Reconciles a POST /v1/chat/messages ack (`{ messageId, duplicate }`)
 * onto the optimistic message with matching `clientMessageId`.
 * Handles BOTH orders:
 * - ACK -> SSE: binds server `id` onto the optimistic bubble; later SSE merges `sequence` by `id`.
 * - SSE -> ACK: finds the already-delivered server message by `id`, attaches `clientMessageId`,
 *   and removes the temporary optimistic/uncertain stub so strictly ONE bubble remains.
 */
export function reconcileSendAck(
  current: ProviderMessage[],
  clientMessageId: string,
  messageId: string
): ProviderMessage[] {
  const confirmedIdx = current.findIndex(
    (m) => m.id === messageId && m.clientMessageId !== clientMessageId
  );
  if (confirmedIdx >= 0) {
    return sortByAuthoritativeSequence(
      current
        .map((m, i) =>
          i === confirmedIdx
            ? { ...m, clientMessageId, pending: false, sendState: "confirmed" as SendItemStatus }
            : m
        )
        .filter((m) => !(m.clientMessageId === clientMessageId && m.id !== messageId))
    );
  }

  return current.map((m) =>
    m.clientMessageId === clientMessageId
      ? { ...m, id: messageId, pending: false, sendState: "confirmed" as SendItemStatus }
      : m
  );
}

/**
 * Updates the delivery state of a specific client-originated bubble by `clientMessageId`.
 */
export function updateMessageSendState(
  current: ProviderMessage[],
  clientMessageId: string,
  sendState: SendItemStatus
): ProviderMessage[] {
  return current.map((m) =>
    m.clientMessageId === clientMessageId
      ? {
          ...m,
          sendState,
          pending: sendState === "queued" || sendState === "sending" || sendState === "slow"
        }
      : m
  );
}

/**
 * Orders all messages that have an authoritative server `sequence` strictly ascending,
 * while keeping any message still awaiting its SSE sequence echo in its original slot.
 */
function sortByAuthoritativeSequence(list: ProviderMessage[]): ProviderMessage[] {
  const sequencedSlots: number[] = [];
  const sequencedItems: ProviderMessage[] = [];

  list.forEach((item, idx) => {
    if (typeof item.sequence === "number") {
      sequencedSlots.push(idx);
      sequencedItems.push(item);
    }
  });

  if (sequencedItems.length <= 1) return list;

  sequencedItems.sort((a, b) => (a.sequence as number) - (b.sequence as number));

  const result = [...list];
  sequencedSlots.forEach((slotIdx, i) => {
    result[slotIdx] = sequencedItems[i];
  });
  return result;
}

export interface UncertainSend {
  text: string;
  clientMessageId: string;
}

export function recordUncertainSend(
  current: UncertainSend[],
  entry: UncertainSend
): UncertainSend[] {
  const cleanText = entry.text.trim();
  if (!cleanText || !entry.clientMessageId) return current;
  const idx = current.findIndex((item) => item.clientMessageId === entry.clientMessageId);
  if (idx >= 0) {
    const next = [...current];
    next[idx] = { text: cleanText, clientMessageId: entry.clientMessageId };
    return next;
  }
  return [...current, { text: cleanText, clientMessageId: entry.clientMessageId }];
}

export function resolveUncertainSend(
  current: UncertainSend[],
  clientMessageId?: string
): UncertainSend[] {
  if (!clientMessageId) return current;
  const next = current.filter((item) => item.clientMessageId !== clientMessageId);
  return next.length === current.length ? current : next;
}

export function findReusableClientMessageId(
  current: UncertainSend[],
  text: string
): string | undefined {
  const cleanText = text.trim();
  if (!cleanText) return undefined;
  return current.find((item) => item.text === cleanText)?.clientMessageId;
}
