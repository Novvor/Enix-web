import type { ProviderMessage } from "./types.ts";

/**
 * Reconciles an incoming confirmed message (from SSE or GET /v1/chat/messages)
 * against the visible message list (which may contain optimistic client messages).
 * Guarantees every message appears strictly ONCE, preserving sequence order.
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
    const merged: ProviderMessage = {
      ...current[existingIdx],
      ...incoming,
      pending: false
    };
    const next = [...current];
    next[existingIdx] = merged;
    return sortBySequencePreservingOrder(next);
  }

  return sortBySequencePreservingOrder([...current, { ...incoming, pending: false }]);
}

/**
 * Reconciles a POST /v1/chat/messages ack (`{ messageId, duplicate }`)
 * onto the optimistic message with matching `clientMessageId`.
 */
export function reconcileSendAck(
  current: ProviderMessage[],
  clientMessageId: string,
  messageId: string
): ProviderMessage[] {
  const alreadyConfirmedById = current.some((m) => m.id === messageId && m.clientMessageId !== clientMessageId);
  if (alreadyConfirmedById) {
    // SSE already delivered the confirmed message before POST ack returned -> remove duplicate optimistic stub
    return current.filter((m) => !(m.clientMessageId === clientMessageId && m.id !== messageId));
  }

  return current.map((m) =>
    m.clientMessageId === clientMessageId ? { ...m, id: messageId, pending: false } : m
  );
}

function sortBySequencePreservingOrder(list: ProviderMessage[]): ProviderMessage[] {
  return list
    .map((item, idx) => ({ item, idx }))
    .sort((a, b) => {
      const seqA = typeof a.item.sequence === "number" ? a.item.sequence : Number.POSITIVE_INFINITY;
      const seqB = typeof b.item.sequence === "number" ? b.item.sequence : Number.POSITIVE_INFINITY;
      if (seqA !== seqB) return seqA - seqB;
      return a.idx - b.idx;
    })
    .map((entry) => entry.item);
}
