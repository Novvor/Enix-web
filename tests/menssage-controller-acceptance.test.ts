import test from "node:test";
import assert from "node:assert/strict";
import {
  MAX_WEBCHAT_MESSAGE_LENGTH,
  MenssageChatController,
  NovvorMessagingProvider,
  getSharedMenssageController,
  parseWebChatMessage,
  resetSharedMenssageControllersForTests,
  validateWebChatApiBaseUrl
} from "../src/lib/assistant/providers/index.ts";

function jsonRes(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers }
  });
}

function controllableSse(): {
  response: Response;
  push: (chunk: string) => void;
  close: () => void;
} {
  let ctrl!: ReadableStreamDefaultController<Uint8Array>;
  const enc = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      ctrl = controller;
    }
  });
  return {
    response: new Response(stream, {
      status: 200,
      headers: { "content-type": "text/event-stream" }
    }),
    push: (chunk) => ctrl.enqueue(enc.encode(chunk)),
    close: () => ctrl.close()
  };
}

function wait(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

// ---------------------------------------------------------------------------
// CASE 1: Envío durante la apertura (Delayed bootstrap + Cancel/Reset before open)
// ---------------------------------------------------------------------------
test("Acceptance 1a: Submitting while bootstrap is delayed sends ZERO POSTs until open, then sends once", async () => {
  let resolveSession!: (r: Response) => void;
  const posted: Array<{ text: string; clientMessageId: string }> = [];

  const mockFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    const method = init?.method || "GET";
    if (url.endsWith("/sessions") && method === "POST") {
      return new Promise<Response>((resolve) => {
        resolveSession = resolve;
      });
    }
    if (url.includes("/v1/chat/messages") && method === "POST") {
      const body = JSON.parse(String(init?.body || "{}"));
      posted.push(body);
      return jsonRes({ messageId: "srv_boot_1", duplicate: false }, 202);
    }
    if (url.includes("/v1/chat/stream")) {
      return controllableSse().response;
    }
    return jsonRes({ messages: [] });
  };

  const provider = new NovvorMessagingProvider({
    apiBaseUrl: "https://api.menssage.test",
    widgetKey: "wk_boot",
    fetchImpl: mockFetch
  });
  const controller = new MenssageChatController({ provider });

  // Submit immediately before session opens
  const submitPromise = controller.submit({ text: "Consulta portada", surfaceId: "hero-input" });
  await wait(25);

  assert.equal(posted.length, 0, "Must fire ZERO POST /messages before session finishes opening");
  assert.equal(controller.getSnapshot().items[0]?.status, "queued");

  // Release bootstrap
  resolveSession(jsonRes({ visitorId: "vis_1", token: "tok_1", resume: "res_1", resumed: false }));
  const result = await submitPromise;

  assert.equal(result.accepted, true);
  assert.equal(result.messageId, "srv_boot_1");
  assert.equal(posted.length, 1, "Must send strictly ONCE after bootstrap opens");
  assert.equal(posted[0].clientMessageId, result.clientMessageId);

  controller.close();
});

test("Acceptance 1b: Cancelling/restarting during delayed bootstrap preserves draft and sends ZERO POSTs in new session", async () => {
  let sessionCount = 0;
  let resolveSlowFirst!: (r: Response) => void;
  let postCount = 0;

  const mockFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    const method = init?.method || "GET";
    if (url.endsWith("/sessions") && method === "POST") {
      sessionCount += 1;
      if (sessionCount === 1) {
        return new Promise<Response>((resolve) => {
          resolveSlowFirst = resolve;
        });
      }
      return jsonRes({ visitorId: "vis_2", token: "tok_2", resume: "res_2", resumed: false });
    }
    if (url.includes("/v1/chat/messages") && method === "POST") {
      postCount += 1;
      return jsonRes({ messageId: "srv_should_not_exist", duplicate: false }, 202);
    }
    if (url.includes("/v1/chat/stream")) {
      return controllableSse().response;
    }
    return jsonRes({ messages: [] });
  };

  const provider = new NovvorMessagingProvider({
    apiBaseUrl: "https://api.menssage.test",
    widgetKey: "wk_boot_cancel",
    fetchImpl: mockFetch
  });
  const controller = new MenssageChatController({ provider });

  const submitPromise = controller.submit({ text: "Texto borrador", surfaceId: "hero-input" });
  await wait(15);
  assert.equal(postCount, 0);

  // User resets session before first bootstrap finishes
  const newSessionPromise = controller.startNewConversation();
  // Resolve the stale first bootstrap AFTER reset (simulating transport that ignores abort)
  resolveSlowFirst(jsonRes({ visitorId: "vis_1", token: "tok_1", resume: "res_1", resumed: false }));

  const [submitRes, newSession] = await Promise.all([submitPromise, newSessionPromise]);
  await wait(25);

  assert.equal(submitRes.accepted, false);
  assert.equal(newSession?.visitorId, "vis_2");
  assert.equal(postCount, 0, "New session MUST receive ZERO automatic POSTs");
  assert.equal(controller.getSnapshot().preservedDraft, "Texto borrador");

  controller.close();
});

// ---------------------------------------------------------------------------
// CASE 2: Doble acción (Enter + CTA) y espera (>15s slow state) + repeat after confirm
// ---------------------------------------------------------------------------
test("Acceptance 2: Double Enter/CTA during slow POST keeps 1 operation & 1 key; post-confirm repeat creates new key", async () => {
  let resolvePost1!: (r: Response) => void;
  const posted: Array<{ text: string; clientMessageId: string }> = [];

  const mockFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    const method = init?.method || "GET";
    if (url.endsWith("/sessions") && method === "POST") {
      return jsonRes({ visitorId: "vis_slow", token: "tok_slow", resume: "res_slow", resumed: false });
    }
    if (url.includes("/v1/chat/messages") && method === "POST") {
      const body = JSON.parse(String(init?.body || "{}"));
      posted.push(body);
      if (posted.length === 1) {
        return new Promise<Response>((resolve) => {
          resolvePost1 = resolve;
        });
      }
      return jsonRes({ messageId: `srv_${posted.length}`, duplicate: false }, 202);
    }
    if (url.includes("/v1/chat/stream")) {
      return controllableSse().response;
    }
    return jsonRes({ messages: [] });
  };

  const provider = new NovvorMessagingProvider({
    apiBaseUrl: "https://api.menssage.test",
    widgetKey: "wk_slow",
    fetchImpl: mockFetch
  });
  // Use 60ms slowThresholdMs to deterministically test the >15s slow-state transition
  const controller = new MenssageChatController({ provider, slowThresholdMs: 60 });
  await controller.open();

  const p1 = controller.submit({ text: "Hola Steve", surfaceId: "hero-input" });
  // Simulate pressing Enter AND clicking CTA while still pending
  const p2 = controller.submit({ text: "Hola Steve", surfaceId: "hero-input" });

  await wait(85);
  assert.equal(controller.getSnapshot().items[0]?.status, "slow", "Delayed send must transition to 'slow'");
  assert.equal(posted.length, 1, "Double action must produce strictly ONE POST");

  resolvePost1(jsonRes({ messageId: "srv_1", duplicate: false }, 202));
  const [r1, r2] = await Promise.all([p1, p2]);
  assert.equal(r1.accepted, true);
  assert.equal(r2.accepted, true);
  assert.equal(r1.clientMessageId, r2.clientMessageId);

  // Deliberate repeat of the SAME text AFTER confirm must generate a NEW clientMessageId
  const r3 = await controller.submit({ text: "Hola Steve", surfaceId: "hero-input" });
  assert.equal(r3.accepted, true);
  assert.notEqual(r3.clientMessageId, r1.clientMessageId);
  assert.equal(posted.length, 2);

  controller.close();
});

// ---------------------------------------------------------------------------
// CASE 3: Acuse perdido con cola + dos inciertos con textos iguales
// ---------------------------------------------------------------------------
test("Acceptance 3: Lost ack with queued B + two identical-text uncertain items keep distinct keys & single in-flight retry", async () => {
  const persistedByKey = new Map<string, { id: string; text: string }>();
  let seq = 0;
  let dropFirstA = true;
  let failIdentical1 = true;
  let failIdentical2 = true;
  let resolveRetryIdentical2!: (r: Response) => void;
  let identical2RetryCalls = 0;

  const mockFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    const method = init?.method || "GET";
    if (url.endsWith("/sessions") && method === "POST") {
      return jsonRes({ visitorId: "vis_q", token: "tok_q", resume: "res_q", resumed: false });
    }
    if (url.includes("/v1/chat/messages") && method === "POST") {
      const body = JSON.parse(String(init?.body || "{}")) as { text: string; clientMessageId: string };
      const existing = persistedByKey.get(body.clientMessageId);
      const id = existing ? existing.id : `srv_${++seq}`;
      const duplicate = Boolean(existing);
      if (!existing) persistedByKey.set(body.clientMessageId, { id, text: body.text });

      if (body.text === "Mensaje A" && dropFirstA) {
        dropFirstA = false;
        throw new Error("Network drop after server persisted A");
      }
      if (body.text === "Repetido" && failIdentical1) {
        failIdentical1 = false;
        throw new Error("Drop identical #1");
      }
      if (body.text === "Repetido" && failIdentical2) {
        failIdentical2 = false;
        throw new Error("Drop identical #2");
      }
      if (body.text === "Repetido" && duplicate && body.clientMessageId === identicalKey2) {
        identical2RetryCalls += 1;
        return new Promise<Response>((resolve) => {
          resolveRetryIdentical2 = resolve;
        });
      }
      return jsonRes({ messageId: id, duplicate }, 202);
    }
    if (url.includes("/v1/chat/stream")) {
      return controllableSse().response;
    }
    return jsonRes({ messages: [] });
  };

  let identicalKey2 = "";
  const provider = new NovvorMessagingProvider({
    apiBaseUrl: "https://api.menssage.test",
    widgetKey: "wk_q",
    fetchImpl: mockFetch
  });
  const controller = new MenssageChatController({ provider });
  await controller.open();

  // Queue A (loses ack) and B (confirms)
  const pA = controller.submit({ text: "Mensaje A" });
  const pB = controller.submit({ text: "Mensaje B" });
  const [resA, resB] = await Promise.all([pA, pB]);

  assert.equal(resA.accepted, false);
  assert.equal(resB.accepted, true);

  // Confirming B MUST NOT resolve A
  const itemA = controller.getSnapshot().items.find((i) => i.clientMessageId === resA.clientMessageId);
  assert.equal(itemA?.status, "uncertain");

  // Retry A -> same clientMessageId -> server deduplicates (duplicate: true) -> 1 copy in history
  const retryA = await controller.retryItem(resA.clientMessageId!);
  assert.equal(retryA.accepted, true);
  assert.equal(retryA.duplicate, true);
  assert.equal(
    Array.from(persistedByKey.values()).filter((m) => m.text === "Mensaje A").length,
    1,
    "Server must hold strictly ONE copy of Mensaje A"
  );

  // Two uncertain items with identical text are tracked as TWO distinct items by clientMessageId
  const dup1 = await controller.submit({ text: "Repetido" });
  const dup2 = await controller.submit({ text: "Repetido" });
  assert.equal(dup1.accepted, false);
  assert.equal(dup2.accepted, false);
  assert.notEqual(dup1.clientMessageId, dup2.clientMessageId);
  identicalKey2 = dup2.clientMessageId!;

  // Retrying dup1 resolves ONLY dup1; dup2 stays uncertain
  const retryDup1 = await controller.retryItem(dup1.clientMessageId!);
  assert.equal(retryDup1.accepted, true);
  const dup2Item = controller.getSnapshot().items.find((i) => i.clientMessageId === dup2.clientMessageId);
  assert.equal(dup2Item?.status, "uncertain");

  // Concurrent double retry on dup2 fires AT MOST ONE active HTTP request
  const r2a = controller.retryItem(dup2.clientMessageId!);
  const r2b = controller.retryItem(dup2.clientMessageId!);
  await wait(20);
  assert.equal(identical2RetryCalls, 1, "At most ONE active request per uncertain item");

  resolveRetryIdentical2(jsonRes({ messageId: persistedByKey.get(identicalKey2)!.id, duplicate: true }, 202));
  const [res2a, res2b] = await Promise.all([r2a, r2b]);
  assert.equal(res2a.accepted, true);
  assert.equal(res2b.accepted, false);

  controller.close();
});

// ---------------------------------------------------------------------------
// CASE 4: ACK->SSE and SSE->ACK (WITHOUT clientMessageId in SSE) + invalid acks
// ---------------------------------------------------------------------------
test("Acceptance 4: Reconciles ACK->SSE and SSE->ACK without clientMessageId in SSE, and rejects malformed acks", async () => {
  const sse = controllableSse();
  let postCall = 0;
  let resolvePost2!: (r: Response) => void;

  const mockFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    const method = init?.method || "GET";
    if (url.endsWith("/sessions") && method === "POST") {
      return jsonRes({ visitorId: "vis_ord", token: "tok_ord", resume: "res_ord", resumed: false });
    }
    if (url.includes("/v1/chat/stream")) {
      return sse.response;
    }
    if (url.includes("/v1/chat/messages") && method === "POST") {
      postCall += 1;
      if (postCall === 1) {
        // Order 1: ACK -> SSE
        return jsonRes({ messageId: "srv_1", duplicate: false }, 202);
      }
      if (postCall === 2) {
        // Order 2: SSE arrives BEFORE ACK
        return new Promise<Response>((resolve) => {
          resolvePost2 = resolve;
        });
      }
      if (postCall === 3) {
        // Invalid ack: empty messageId
        return jsonRes({ messageId: "   ", duplicate: false }, 202);
      }
      if (postCall === 4) {
        // Invalid ack: missing duplicate
        return jsonRes({ messageId: "srv_bad_4" }, 202);
      }
      // Invalid ack: non-boolean duplicate
      return jsonRes({ messageId: "srv_bad_5", duplicate: "false" }, 202);
    }
    return jsonRes({ messages: [] });
  };

  const provider = new NovvorMessagingProvider({
    apiBaseUrl: "https://api.menssage.test",
    widgetKey: "wk_ord",
    fetchImpl: mockFetch
  });
  const controller = new MenssageChatController({ provider });
  await controller.open();

  // Order 1: ACK -> SSE (SSE has NO clientMessageId)
  const r1 = await controller.submit({ text: "Primero" });
  assert.equal(r1.accepted, true);
  sse.push(`data: ${JSON.stringify({ id: "srv_1", sequence: 1, sender: "customer", direction: "inbound", text: "Primero" })}\n\n`);
  await wait(20);
  assert.equal(controller.getSnapshot().messages.length, 1);
  assert.equal(controller.getSnapshot().messages[0].sequence, 1);

  // Order 2: SSE -> ACK (SSE has NO clientMessageId and arrives BEFORE 202 ACK)
  const p2 = controller.submit({ text: "Segundo" });
  await wait(15);
  sse.push(`data: ${JSON.stringify({ id: "srv_2", sequence: 2, sender: "customer", direction: "inbound", text: "Segundo" })}\n\n`);
  await wait(15);
  // Before ACK, controller must NOT confirm optimistic item by text similarity
  assert.equal(
    controller.getSnapshot().items.find((i) => i.text === "Segundo")?.status,
    "sending",
    "Must NOT infer confirmation by text similarity before ACK"
  );

  resolvePost2(jsonRes({ messageId: "srv_2", duplicate: false }, 202));
  const r2 = await p2;
  assert.equal(r2.accepted, true);
  assert.equal(controller.getSnapshot().messages.length, 2, "SSE->ACK must merge into strictly 1 bubble for Segundo");
  assert.deepEqual(
    controller.getSnapshot().messages.map((m) => m.id),
    ["srv_1", "srv_2"]
  );

  // Invalid acks: empty ID, missing duplicate, non-boolean duplicate -> all stay uncertain
  const r3 = await controller.submit({ text: "Bad 3" });
  const r4 = await controller.submit({ text: "Bad 4" });
  const r5 = await controller.submit({ text: "Bad 5" });
  assert.equal(r3.accepted, false);
  assert.equal(r4.accepted, false);
  assert.equal(r5.accepted, false);

  controller.close();
});

// ---------------------------------------------------------------------------
// CASE 5: Cierre y reapertura + >100 mensajes pendientes + 55s SSE reconnect + polling fallback
// ---------------------------------------------------------------------------
test("Acceptance 5: Reopen drains >100 pending messages in order, reconnects on normal SSE close, and falls back to polling on error", async () => {
  const allServerMessages = Array.from({ length: 125 }, (_, i) => ({
    id: `srv_m_${i + 1}`,
    sequence: i + 1,
    sender: i % 2 === 0 ? "customer" : "agent",
    direction: i % 2 === 0 ? "inbound" : "outbound",
    text: `Msg ${i + 1}`,
    createdAt: new Date(1700000000000 + i * 1000).toISOString()
  }));

  let sessionCalls = 0;
  let streamCalls = 0;
  const historyUrls: string[] = [];
  let secondSse!: ReturnType<typeof controllableSse>;

  const mockFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    const method = init?.method || "GET";
    if (url.endsWith("/sessions") && method === "POST") {
      sessionCalls += 1;
      const body = JSON.parse(String(init?.body || "{}"));
      return jsonRes({
        visitorId: "vis_reopen",
        token: `tok_${sessionCalls}`,
        resume: "res_reopen",
        resumed: Boolean(body.resume)
      });
    }
    if (url.includes("/v1/chat/messages") && method === "GET") {
      historyUrls.push(url);
      const parsed = new URL(url);
      const after = Number(parsed.searchParams.get("after") || "0");
      const limit = Number(parsed.searchParams.get("limit") || "100");
      const slice = allServerMessages.filter((m) => m.sequence > after).slice(0, limit);
      return jsonRes({ messages: slice });
    }
    if (url.includes("/v1/chat/stream")) {
      streamCalls += 1;
      if (streamCalls === 1) return controllableSse().response;
      if (streamCalls === 2) {
        secondSse = controllableSse();
        return secondSse.response;
      }
      // Stream #3 fails -> fallback to polling
      return jsonRes({ error: "stream unavailable" }, 503);
    }
    return jsonRes({ messages: [] });
  };

  const provider = new NovvorMessagingProvider({
    apiBaseUrl: "https://api.menssage.test",
    widgetKey: "wk_reopen",
    reconnectDelayMs: 50,
    pollingIntervalMs: 150,
    fetchImpl: mockFetch
  });
  const controller = new MenssageChatController({ provider });

  // First open, then close
  await controller.open();
  assert.equal(controller.getSnapshot().visitorId, "vis_reopen");
  controller.close();

  // Reopen -> must paginate >100 messages (100 + 25) with zero gaps/duplicates
  await controller.open();
  await wait(30);

  const snap = controller.getSnapshot();
  assert.equal(snap.visitorId, "vis_reopen");
  assert.equal(snap.messages.length, 125, "Must load all 125 pending messages across 2 pages");
  assert.equal(snap.lastSequence, 125);
  assert.equal(historyUrls[0]?.includes("after=0&limit=100"), true);
  assert.equal(historyUrls[1]?.includes("after=100&limit=100"), true);
  assert.equal(streamCalls, 2, "Must open strictly ONE SSE stream on reopen");

  // Simulate normal 55s SSE close -> should reconnect (streamCalls becomes 3, which returns 503 -> polling)
  allServerMessages.push({
    id: "srv_m_126",
    sequence: 126,
    sender: "human",
    direction: "outbound",
    text: "Respuesta Equipo ENIX",
    createdAt: new Date().toISOString()
  });
  secondSse.close();
  await wait(120);

  assert.equal(controller.getSnapshot().messages.length, 126);
  assert.equal(controller.getSnapshot().messages[125].senderLabel, "Equipo ENIX");
  assert.equal(controller.getSnapshot().lastSequence, 126);

  // Add message 127 and verify polling fallback delivers it cleanly
  allServerMessages.push({
    id: "srv_m_127",
    sequence: 127,
    sender: "agent",
    direction: "outbound",
    text: "Vuelve Steve",
    createdAt: new Date().toISOString()
  });
  await wait(220);

  assert.equal(controller.getSnapshot().messages.length, 127);
  assert.equal(controller.getSnapshot().messages[126].senderLabel, "Steve");

  controller.close();
});

// ---------------------------------------------------------------------------
// CASE 6: Stale/late responses after session change (including late 401)
// ---------------------------------------------------------------------------
test("Acceptance 6: Late 401 & stale history from old session cause ZERO renewals, POSTs, emissions, or errors in new session", async () => {
  let sessionCall = 0;
  let resolveStalePost!: (r: Response) => void;
  let postCalls = 0;
  let renewalCallsAfterSwitch = 0;
  let switched = false;

  const mockFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    const method = init?.method || "GET";
    if (url.endsWith("/sessions") && method === "POST") {
      sessionCall += 1;
      if (switched) renewalCallsAfterSwitch += 1;
      return jsonRes({
        visitorId: `vis_${sessionCall}`,
        token: `tok_${sessionCall}`,
        resume: `res_${sessionCall}`,
        resumed: false
      });
    }
    if (url.includes("/v1/chat/messages") && method === "POST") {
      postCalls += 1;
      // Transport that resolves EVEN AFTER abort signal fires!
      return new Promise<Response>((resolve) => {
        resolveStalePost = resolve;
      });
    }
    if (url.includes("/v1/chat/stream")) {
      return controllableSse().response;
    }
    return jsonRes({ messages: [] });
  };

  const provider = new NovvorMessagingProvider({
    apiBaseUrl: "https://api.menssage.test",
    widgetKey: "wk_stale",
    fetchImpl: mockFetch
  });
  const controller = new MenssageChatController({ provider });

  await controller.open();
  const staleSendPromise = controller.submit({ text: "Viejo mensaje" });
  await wait(20);
  assert.equal(postCalls, 1);

  // Switch to a brand-new session
  await controller.startNewConversation();
  switched = true;
  assert.equal(controller.getSnapshot().visitorId, "vis_2");

  // Release a LATE 401 on the old session's send!
  resolveStalePost(jsonRes({ error: "expired" }, 401));
  const staleRes = await staleSendPromise;
  await wait(30);

  assert.equal(staleRes.accepted, false);
  assert.equal(staleRes.stale, true);
  assert.equal(renewalCallsAfterSwitch, 0, "Late 401 from old session MUST NOT trigger renewal");
  assert.equal(postCalls, 1, "Late 401 MUST NOT trigger retry POST into new session");
  assert.equal(controller.getSnapshot().visitorId, "vis_2");
  assert.equal(controller.getSnapshot().messages.length, 0);
  assert.equal(controller.getSnapshot().error, null);
  assert.equal(controller.getSnapshot().lastSequence, 0);

  controller.close();
});

// ---------------------------------------------------------------------------
// CASE 7: Sesión perdida (resumed: false / otro visitante)
// ---------------------------------------------------------------------------
test("Acceptance 7: Lost session preserves draft, dispatches ZERO sends to other visitor, and startNewConversation never auto-resends", async () => {
  let sessionCall = 0;
  let postCalls = 0;

  const mockFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    const method = init?.method || "GET";
    if (url.endsWith("/sessions") && method === "POST") {
      sessionCall += 1;
      if (sessionCall === 1) {
        return jsonRes({ visitorId: "vis_orig", token: "tok_1", resume: "res_1", resumed: false });
      }
      if (sessionCall === 2) {
        // Server says old session expired and created a different visitor
        return jsonRes({ visitorId: "vis_OTHER", token: "tok_other", resume: "res_other", resumed: false });
      }
      return jsonRes({ visitorId: "vis_fresh", token: "tok_fresh", resume: "res_fresh", resumed: false });
    }
    if (url.includes("/v1/chat/messages") && method === "POST") {
      postCalls += 1;
      return jsonRes({ error: "expired" }, 401);
    }
    if (url.includes("/v1/chat/stream")) {
      return controllableSse().response;
    }
    return jsonRes({ messages: [] });
  };

  const provider = new NovvorMessagingProvider({
    apiBaseUrl: "https://api.menssage.test",
    widgetKey: "wk_lost",
    fetchImpl: mockFetch
  });
  const controller = new MenssageChatController({ provider });

  await controller.open();
  const res = await controller.submit({ text: "Mi borrador valioso" });

  assert.equal(res.accepted, false);
  assert.equal(res.sessionLost, true);
  assert.equal(postCalls, 1, "Must NEVER resend into vis_OTHER");
  assert.equal(controller.getSnapshot().status, "session_lost");
  assert.equal(controller.getSnapshot().preservedDraft, "Mi borrador valioso");

  // User explicitly clicks "Iniciar nueva conversación"
  await controller.startNewConversation();
  await wait(25);

  assert.equal(controller.getSnapshot().visitorId, "vis_fresh");
  assert.equal(postCalls, 1, "startNewConversation MUST NOT auto-resend previous draft");
  assert.equal(controller.getSnapshot().messages.length, 0);

  controller.close();
});

// ---------------------------------------------------------------------------
// CASE 8: Seguridad de origen, fetch options, límite 2,000 chars, neutral system/api, shared registry
// ---------------------------------------------------------------------------
test("Acceptance 8: Origin validation, secure fetch flags, 2000-char limit, neutral system/api senders & shared controller instance", async () => {
  // Origin validation
  assert.equal(validateWebChatApiBaseUrl("https://api.menssage.example/"), "https://api.menssage.example");
  assert.equal(validateWebChatApiBaseUrl("http://127.0.0.1:4000"), "http://127.0.0.1:4000");
  assert.equal(validateWebChatApiBaseUrl("http://localhost:4000"), "http://localhost:4000");
  assert.throws(() => validateWebChatApiBaseUrl("http://api.menssage.example"), /HTTPS is required/);
  assert.throws(() => validateWebChatApiBaseUrl("https://user:pass@api.menssage.example"), /credentials/);

  // Neutral senders for system & api
  const sysMsg = parseWebChatMessage({ id: "s1", sequence: 1, sender: "system", direction: "outbound", text: "Conversación transferida" });
  const apiMsg = parseWebChatMessage({ id: "s2", sequence: 2, sender: "api", direction: "outbound", text: "Evento API" });
  const humanMsg = parseWebChatMessage({ id: "s3", sequence: 3, sender: "human", direction: "outbound", text: "Hola humano" });
  const agentMsg = parseWebChatMessage({ id: "s4", sequence: 4, sender: "agent", direction: "outbound", text: "Hola Steve" });

  assert.equal(sysMsg?.role, "system");
  assert.equal(sysMsg?.senderLabel, undefined);
  assert.equal(apiMsg?.role, "system");
  assert.equal(apiMsg?.senderLabel, undefined);
  assert.equal(humanMsg?.senderLabel, "Equipo ENIX");
  assert.equal(agentMsg?.senderLabel, "Steve");

  // Secure fetch flags (credentials:"omit", redirect:"error", cache:"no-store", no token in URL)
  const capturedInits: Array<{ url: string; init?: RequestInit }> = [];
  const mockFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    capturedInits.push({ url, init });
    if (url.endsWith("/sessions")) {
      return jsonRes({ visitorId: "vis_sec", token: "tok_secret_123", resume: "res_secret", resumed: false });
    }
    if (url.includes("/v1/chat/stream")) {
      return controllableSse().response;
    }
    return jsonRes({ messages: [] });
  };

  resetSharedMenssageControllersForTests();
  const c1 = getSharedMenssageController({
    apiBaseUrl: "https://api.menssage.test",
    widgetKey: "wk_shared",
    fetchImpl: mockFetch
  });
  const c2 = getSharedMenssageController({
    apiBaseUrl: "https://api.menssage.test",
    widgetKey: "wk_shared"
  });
  assert.strictEqual(c1, c2, "Hero and drawer MUST share the exact same controller instance");

  await c1.open();
  for (const call of capturedInits) {
    assert.equal(call.init?.credentials, "omit");
    assert.equal(call.init?.redirect, "error");
    assert.equal(call.init?.cache, "no-store");
    assert.ok(!call.url.includes("tok_secret_123"), "Bearer token must NEVER appear in URL");
    assert.ok(!call.url.includes("res_secret"), "Resume token must NEVER appear in URL");
  }

  // 2,000-char limit enforced locally
  const tooLong = await c1.submit({ text: "a".repeat(MAX_WEBCHAT_MESSAGE_LENGTH + 1) });
  assert.equal(tooLong.accepted, false);
  assert.equal(tooLong.errorCode, "invalid_payload");

  resetSharedMenssageControllersForTests();
});

// ---------------------------------------------------------------------------
// CASE 9: Second DIFFERENT message from Hero while first is pending is NEVER lost
// ---------------------------------------------------------------------------
test("Acceptance 9: Second different message from hero-input while first is pending is queued & delivered (not dropped)", async () => {
  let resolveFirst!: (r: Response) => void;
  const posted: Array<{ text: string; clientMessageId: string }> = [];

  const mockFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    const method = init?.method || "GET";
    if (url.endsWith("/sessions") && method === "POST") {
      return jsonRes({ visitorId: "vis_hero2", token: "tok_h2", resume: "res_h2", resumed: false });
    }
    if (url.includes("/v1/chat/messages") && method === "POST") {
      const body = JSON.parse(String(init?.body || "{}"));
      posted.push(body);
      if (posted.length === 1) {
        return new Promise<Response>((resolve) => {
          resolveFirst = resolve;
        });
      }
      return jsonRes({ messageId: `srv_${posted.length}`, duplicate: false }, 202);
    }
    if (url.includes("/v1/chat/stream")) {
      return controllableSse().response;
    }
    return jsonRes({ messages: [] });
  };

  const provider = new NovvorMessagingProvider({
    apiBaseUrl: "https://api.menssage.test",
    widgetKey: "wk_hero2",
    fetchImpl: mockFetch
  });
  const controller = new MenssageChatController({ provider });
  await controller.open();

  // First message pending on hero-input
  const p1 = controller.submit({ text: "Primera consulta", surfaceId: "hero-input" });
  // Duplicate click of the SAME text -> deduplicated
  const p1Dup = controller.submit({ text: "Primera consulta", surfaceId: "hero-input" });
  // Second DIFFERENT message typed & sent from hero-input while #1 is still in flight -> MUST be queued!
  const p2 = controller.submit({ text: "Segunda consulta distinta", surfaceId: "hero-input" });

  await wait(20);
  assert.equal(posted.length, 1);

  resolveFirst(jsonRes({ messageId: "srv_1", duplicate: false }, 202));
  const [r1, r1Dup, r2] = await Promise.all([p1, p1Dup, p2]);

  assert.equal(r1.accepted, true);
  assert.equal(r1Dup.clientMessageId, r1.clientMessageId, "Same pending text must still deduplicate");
  assert.equal(r2.accepted, true, "Second distinct message from Hero MUST NOT be lost");
  assert.notEqual(r2.clientMessageId, r1.clientMessageId);
  assert.deepEqual(
    posted.map((p) => p.text),
    ["Primera consulta", "Segunda consulta distinta"]
  );

  controller.close();
});

// ---------------------------------------------------------------------------
// CASE 10: Retry button works after closing and reopening chat with the SAME visitor
// ---------------------------------------------------------------------------
test("Acceptance 10: retryItem works after close() + reopen with same visitorId & exact same clientMessageId", async () => {
  let failFirstSend = true;
  const postedKeys: string[] = [];

  const mockFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    const method = init?.method || "GET";
    if (url.endsWith("/sessions") && method === "POST") {
      const body = JSON.parse(String(init?.body || "{}"));
      return jsonRes({
        visitorId: "vis_retry_reopen",
        token: "tok_rr",
        resume: "res_rr",
        resumed: Boolean(body.resume)
      });
    }
    if (url.includes("/v1/chat/messages") && method === "POST") {
      const body = JSON.parse(String(init?.body || "{}")) as { clientMessageId: string };
      postedKeys.push(body.clientMessageId);
      if (failFirstSend) {
        failFirstSend = false;
        throw new Error("Transient drop");
      }
      return jsonRes({ messageId: "srv_recovered", duplicate: true }, 202);
    }
    if (url.includes("/v1/chat/stream")) {
      return controllableSse().response;
    }
    return jsonRes({ messages: [] });
  };

  const provider = new NovvorMessagingProvider({
    apiBaseUrl: "https://api.menssage.test",
    widgetKey: "wk_rr",
    fetchImpl: mockFetch
  });
  const controller = new MenssageChatController({ provider });

  await controller.open();
  const failed = await controller.submit({ text: "Mensaje incierto" });
  assert.equal(failed.accepted, false);
  assert.equal(controller.getSnapshot().items[0]?.status, "uncertain");

  // User closes drawer and reopens with the SAME visitor
  controller.close();
  await controller.open();
  assert.equal(controller.getSnapshot().visitorId, "vis_retry_reopen");

  // Clicking Retry MUST work and send the EXACT SAME clientMessageId
  const retried = await controller.retryItem(failed.clientMessageId!);
  assert.equal(retried.accepted, true, "Retry MUST succeed after close + reopen for the same visitor");
  assert.equal(retried.messageId, "srv_recovered");
  assert.equal(postedKeys.length, 2);
  assert.equal(postedKeys[0], postedKeys[1], "Retry after reopen MUST reuse exact same clientMessageId");

  controller.close();
});

// ---------------------------------------------------------------------------
// CASE 11: HTTP 403 leaves controller offline (status === "error", isLive === false)
// ---------------------------------------------------------------------------
test("Acceptance 11: HTTP 403 on session open sets status='error' and isLive=false (never live)", async () => {
  const mockFetch: typeof fetch = async () => jsonRes({ error: "forbidden" }, 403);
  const provider = new NovvorMessagingProvider({
    apiBaseUrl: "https://api.menssage.test",
    widgetKey: "wk_403",
    fetchImpl: mockFetch
  });
  const controller = new MenssageChatController({ provider });

  const session = await controller.open();
  assert.equal(session, null);
  assert.equal(controller.getSnapshot().status, "error");
  assert.equal(controller.getSnapshot().isLive, false);
  assert.ok(controller.getSnapshot().error?.includes("autorizado"));

  controller.close();
});

test("SSE renews after a transient 503 and resumes delivery from the same visitor's cursor", async () => {
  const streamCursors: number[] = [];
  const streamBearers: Array<string | null> = [];
  const sessionBodies: object[] = [];
  const received: number[] = [];
  const statuses: string[] = [];
  let messagePosts = 0;
  const firstStream = controllableSse();
  const resumedStream = controllableSse();
  const wireMessage = (sequence: number) => ({
    id: `message-${sequence}`,
    sequence,
    sender: "agent",
    direction: "outbound",
    text: `Steve ${sequence}`,
    createdAt: "2026-12-03T00:00:00Z"
  });
  const pushMessage = (stream: typeof firstStream, sequence: number) =>
    stream.push(`event: message\ndata: ${JSON.stringify(wireMessage(sequence))}\n\n`);

  const provider = new NovvorMessagingProvider({
    apiBaseUrl: "https://api.menssage.test",
    widgetKey: "wk_sse_renewal",
    reconnectDelayMs: 50,
    fetchImpl: async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith("/sessions")) {
        const body = JSON.parse(String(init?.body));
        sessionBodies.push(body);
        if (sessionBodies.length === 2) return jsonRes({}, 503);
        return jsonRes({
          visitorId: "same-visitor",
          token: sessionBodies.length === 1 ? "initial-bearer" : "renewed-bearer",
          resume: "same-visitor-resume",
          resumed: Boolean(body.resume)
        });
      }
      if (url.pathname === "/v1/chat/stream") {
        streamCursors.push(Number(url.searchParams.get("after")));
        streamBearers.push(new Headers(init?.headers).get("authorization"));
        if (streamCursors.length === 1) return firstStream.response;
        if (streamCursors.length === 2) return jsonRes({}, 401);
        return resumedStream.response;
      }
      if (init?.method === "POST") messagePosts += 1;
      return jsonRes({ messages: [] });
    }
  });

  try {
    await provider.connect({
      onMessage: (message) => received.push(message.sequence!),
      onStatusChange: (status) => statuses.push(status)
    });
    pushMessage(firstStream, 7);
    firstStream.close();

    for (let i = 0; i < 100 && streamCursors.length < 3; i++) await wait(10);
    assert.deepEqual(sessionBodies, [{}, { resume: "same-visitor-resume" }, { resume: "same-visitor-resume" }]);
    assert.deepEqual(streamCursors, [0, 7, 7]);
    assert.equal(streamBearers[2], "Bearer renewed-bearer");
    assert.equal(provider.getVisitorId(), "same-visitor");
    assert(statuses.includes("reconnecting"));
    pushMessage(resumedStream, 8);
    for (let i = 0; i < 100 && received.length < 2; i++) await wait(10);
    assert.deepEqual(received, [7, 8]);
    assert.equal(provider.getCurrentSequence(), 8);
    assert.equal(messagePosts, 0);
  } finally {
    provider.disconnect();
    resumedStream.close();
  }
});

test("SSE renewal stops on terminal denial, exhaustion or closing the context", async (t) => {
  for (const scenario of ["forbidden", "exhausted", "closed"] as const) {
    await t.test(scenario, async () => {
      let sessions = 0;
      let streams = 0;
      const statuses: string[] = [];
      const provider = new NovvorMessagingProvider({
        apiBaseUrl: "https://api.menssage.test",
        widgetKey: "wk_sse_renewal_stops",
        reconnectDelayMs: 50,
        fetchImpl: async (input) => {
          if (String(input).endsWith("/sessions")) {
            sessions += 1;
            if (sessions === 1) {
              return jsonRes({ visitorId: "visitor", token: "bearer", resume: "resume", resumed: false });
            }
            return jsonRes({}, scenario === "forbidden" ? 403 : 503);
          }
          streams += 1;
          return jsonRes({}, 401);
        }
      });
      try {
        await provider.connect({ onStatusChange: (status) => statuses.push(status) });
        for (let i = 0; i < 100 && sessions < 2; i++) await wait(5);
        assert.equal(sessions, 2);
        if (scenario === "closed") provider.disconnect();
        if (scenario === "exhausted") {
          for (let i = 0; i < 150 && statuses.at(-1) !== "error"; i++) await wait(5);
          assert.equal(statuses.at(-1), "error");
        }
        await wait(100);
        assert.equal(sessions, scenario === "exhausted" ? 5 : 2);
        assert.equal(streams, 1);
        assert.equal(provider.isNovvorMessagingLive, false);
        if (scenario !== "closed") assert.equal(statuses.at(-1), "error");
      } finally {
        provider.disconnect();
      }
    });
  }
});
