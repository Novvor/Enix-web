import type { ProviderMessage } from "./types.ts";

/**
 * Reconciles an incoming confirmed message (from SSE or GET /v1/chat/messages)
 * against the visible message list (which may contain optimistic client messages).
 * Guarantees every message appears strictly ONCE and orders confirmed messages by
 * their authoritative server `sequence`.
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
      // Preserve clientMessageId if server echo omitted it
      clientMessageId: incoming.clientMessageId || prev.clientMessageId,
      // Keep authoritative sequence once known
      sequence: typeof incoming.sequence === "number" ? incoming.sequence : prev.sequence,
      pending: false
    };
    const next = [...current];
    next[existingIdx] = merged;
    return sortByAuthoritativeSequence(next);
  }

  return sortByAuthoritativeSequence([...current, { ...incoming, pending: false }]);
}

/**
 * Reconciles a POST /v1/chat/messages ack (`{ messageId, duplicate }`)
 * onto the optimistic message with matching `clientMessageId`.
 * Associates the server `id` while leaving `sequence` to be confirmed by the SSE/history echo.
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
    // SSE already delivered the confirmed message (with sequence) before POST ack returned:
    // attach clientMessageId to it and remove the temporary optimistic stub.
    return sortByAuthoritativeSequence(
      current
        .map((m, i) => (i === confirmedIdx ? { ...m, clientMessageId, pending: false } : m))
        .filter((m) => !(m.clientMessageId === clientMessageId && m.id !== messageId))
    );
  }

  return current.map((m) =>
    m.clientMessageId === clientMessageId ? { ...m, id: messageId, pending: false } : m
  );
}

/**
 * Orders all messages that have an authoritative server `sequence` strictly ascending,
 * while keeping any message still awaiting its SSE sequence echo in its original slot
 * (so a newly sent customer question never jumps below an assistant reply).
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
