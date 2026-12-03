import test from "node:test";
import assert from "node:assert/strict";
import {
  NovvorMessagingProvider,
  findReusableClientMessageId,
  reconcileIncomingMessage,
  reconcileSendAck,
  recordUncertainSend,
  resolveSteveProviderConfig,
  resolveUncertainSend,
  type ProviderMessage,
  type UncertainSend
} from "../src/lib/assistant/providers/index.ts";
import { processCommercialTurn } from "../src/lib/project/guided-engine.ts";
import { createEmptyBrief, createInitialLeadCapture } from "../src/lib/project/schema.ts";
import { isAllowedInternalLink, normalizePageId } from "../src/lib/project/catalog.ts";

function makeJsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers }
  });
}

function makeSseResponse(chunks: string[]): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk));
      }
      controller.close();
    }
  });
  return new Response(stream, {
    status: 200,
    headers: { "content-type": "text/event-stream" }
  });
}

// ---------------------------------------------------------------------------
// WEB CHAT v1 (MENSSAGE / NOVVOR MESSAGING) CONTRACT TESTS
// ---------------------------------------------------------------------------

test("WebChat v1.1: Provider config defaults strictly to 'enix' unless explicitly enabled & complete", () => {
  assert.equal(resolveSteveProviderConfig({}).activeKind, "enix");
  assert.equal(
    resolveSteveProviderConfig({ PUBLIC_STEVE_PROVIDER: "novvor-messaging" }).activeKind,
    "enix",
    "Missing base URL and widgetKey must keep ENIX default active"
  );
  const enabled = resolveSteveProviderConfig({
    PUBLIC_STEVE_PROVIDER: "novvor-messaging",
    PUBLIC_NOVVOR_API_BASE: "https://api.menssage.test",
    PUBLIC_NOVVOR_WIDGET_KEY: "wk_enix_web_01"
  });
  assert.equal(enabled.activeKind, "novvor-messaging");
  assert.equal(enabled.isNovvorConfigured, true);
});

test("WebChat v1.2: Session bootstrap ({ visitorId, token, resume, resumed }), sender mapping (agent/human -> Equipo ENIX) & SSE dedup", async () => {
  const seenUrls: string[] = [];
  const authHeaders: string[] = [];
  const received: ProviderMessage[] = [];

  const mockFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    seenUrls.push(url);
    const headers = new Headers(init?.headers);
    if (headers.get("authorization")) authHeaders.push(headers.get("authorization")!);

    if (url.endsWith("/v1/chat/wk_test/sessions")) {
      const body = JSON.parse(String(init?.body || "{}")) as Record<string, unknown>;
      assert.deepEqual(body, {}, "Initial session request must send empty object {}");
      return makeJsonResponse({
        visitorId: "vis_01",
        token: "vtok_memory_secret_123",
        resume: "res_tok_01",
        resumed: false
      });
    }

    if (url.includes("/v1/chat/stream?after=")) {
      return makeSseResponse([
        `event: message\ndata: ${JSON.stringify({ id: "m-2", sequence: 2, sender: "agent", direction: "outbound", text: "Hola, soy Steve" })}\n\n`,
        // Duplicate message id must be deduplicated
        `event: message\ndata: ${JSON.stringify({ id: "m-2", sequence: 2, sender: "agent", direction: "outbound", text: "Hola, soy Steve" })}\n\n`,
        `event: message\ndata: ${JSON.stringify({ id: "m-3", sequence: 3, sender: "human", direction: "outbound", text: "Hola, aquí el equipo humano" })}\n\n`
      ]);
    }

    if (url.includes("/v1/chat/messages?after=")) {
      return makeJsonResponse({ messages: [] });
    }

    return makeJsonResponse({}, 404);
  };

  const provider = new NovvorMessagingProvider({
    apiBaseUrl: "https://api.menssage.test/",
    widgetKey: "wk_test",
    pollingIntervalMs: 5000,
    fetchImpl: mockFetch
  });

  assert.equal(provider.isNovvorMessagingLive, false);
  const session = await provider.connect({
    onMessage: (m) => received.push(m)
  });

  await new Promise((r) => setTimeout(r, 30));

  assert.equal(session.visitorId, "vis_01");
  assert.equal(session.resumed, false);
  assert.equal(provider.isNovvorMessagingLive, true);
  assert.equal(received.length, 2, "Duplicate SSE message must be deduplicated");
  assert.equal(received[0].sender, "agent");
  assert.equal(received[0].senderLabel, "Steve");
  assert.equal(received[1].sender, "human");
  assert.equal(received[1].role, "operator");
  assert.equal(received[1].senderLabel, "Equipo ENIX");
  assert.equal(provider.getCurrentSequence(), 3);

  for (const u of seenUrls) {
    assert.ok(!u.includes("vtok_memory_secret_123"), "Bearer token must never leak in URL");
  }
  assert.ok(authHeaders.some((h) => h === "Bearer vtok_memory_secret_123"));

  provider.disconnect();
});

test("WebChat v1.3: Send uses { text, clientMessageId }, reads { messageId, duplicate }, and reconciles optimistic bubble to appear strictly ONCE", async () => {
  let sentBody: Record<string, unknown> | null = null;

  const mockFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    if (url.endsWith("/v1/chat/wk_send/sessions")) {
      return makeJsonResponse({ visitorId: "vis_send", token: "vtok_send", resume: "res_send", resumed: false });
    }
    if (url.endsWith("/v1/chat/messages") && init?.method === "POST") {
      sentBody = JSON.parse(String(init.body || "{}")) as Record<string, unknown>;
      return makeJsonResponse({ messageId: "srv_msg_99", duplicate: false });
    }
    return makeSseResponse([]);
  };

  const provider = new NovvorMessagingProvider({
    apiBaseUrl: "https://api.menssage.test",
    widgetKey: "wk_send",
    fetchImpl: mockFetch
  });

  await provider.connect();

  let uiMessages: ProviderMessage[] = [
    {
      id: "cli_123",
      clientMessageId: "cli_123",
      sender: "customer",
      direction: "inbound",
      role: "user",
      text: "Necesito una web",
      createdAt: new Date().toISOString(),
      pending: true
    }
  ];

  const ack = await provider.sendMessage({ text: "Necesito una web", clientMessageId: "cli_123" });
  assert.deepEqual(sentBody, { text: "Necesito una web", clientMessageId: "cli_123" });
  assert.equal(ack.accepted, true);
  assert.equal(ack.messageId, "srv_msg_99");
  assert.equal(ack.duplicate, false);

  uiMessages = reconcileSendAck(uiMessages, "cli_123", ack.messageId!);
  assert.equal(uiMessages.length, 1);
  assert.equal(uiMessages[0].id, "srv_msg_99");
  assert.equal(uiMessages[0].pending, false);

  // Now SSE echoes the confirmed message back -> must still be strictly 1 message!
  uiMessages = reconcileIncomingMessage(uiMessages, {
    id: "srv_msg_99",
    clientMessageId: "cli_123",
    sequence: 1,
    sender: "customer",
    direction: "inbound",
    role: "user",
    text: "Necesito una web",
    createdAt: new Date().toISOString()
  });
  assert.equal(uiMessages.length, 1, "Confirmed SSE echo must reconcile in-place without duplicating");
  assert.equal(uiMessages[0].sequence, 1);

  provider.disconnect();
});

test("WebChat v1.4: HTTP 401 resumes with { resume } and retries ONLY if resumed:true AND same visitorId", async () => {
  let sessionCalls = 0;
  let sendAttempts = 0;
  const sentClientIds: string[] = [];
  const sessionBodies: Array<Record<string, unknown>> = [];

  const mockFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    if (url.endsWith("/v1/chat/wk_401_ok/sessions")) {
      sessionCalls += 1;
      sessionBodies.push(JSON.parse(String(init?.body || "{}")) as Record<string, unknown>);
      return makeJsonResponse({
        visitorId: "vis_same_401",
        token: sessionCalls === 1 ? "vtok_expired" : "vtok_refreshed",
        resume: "res_valid_token",
        resumed: sessionCalls > 1
      });
    }
    if (url.endsWith("/v1/chat/messages") && init?.method === "POST") {
      sendAttempts += 1;
      const body = JSON.parse(String(init.body || "{}")) as { clientMessageId: string };
      sentClientIds.push(body.clientMessageId);
      const auth = new Headers(init.headers).get("authorization");
      if (auth === "Bearer vtok_expired") {
        return makeJsonResponse({ error: "token_expired" }, 401);
      }
      return makeJsonResponse({ messageId: "srv_msg_recovered", duplicate: false });
    }
    if (url.includes("/v1/chat/messages?after=")) {
      return makeJsonResponse({ messages: [] });
    }
    return makeSseResponse([]);
  };

  const provider = new NovvorMessagingProvider({
    apiBaseUrl: "https://api.menssage.test",
    widgetKey: "wk_401_ok",
    fetchImpl: mockFetch
  });

  await provider.connect();
  const res = await provider.sendMessage({
    text: "Queremos cotizar un portal",
    clientMessageId: "idem-stable-42"
  });

  assert.equal(res.accepted, true);
  assert.equal(res.messageId, "srv_msg_recovered");
  assert.equal(sendAttempts, 2);
  assert.deepEqual(sentClientIds, ["idem-stable-42", "idem-stable-42"]);
  assert.deepEqual(sessionBodies[1], { resume: "res_valid_token" });

  provider.disconnect();
});

test("WebChat v1.5: Lost session (resumed:false OR different visitorId) MUST NOT resend message into new conversation", async () => {
  let sessionCalls = 0;
  let sendAttempts = 0;
  let reportedCode = "";
  let reportedUnsentId = "";
  let reportedStatus = "";

  const mockFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    if (url.endsWith("/v1/chat/wk_lost/sessions")) {
      sessionCalls += 1;
      if (sessionCalls === 1) {
        return makeJsonResponse({
          visitorId: "vis_original_A",
          token: "vtok_old",
          resume: "res_expired",
          resumed: false
        });
      }
      // Server could not resume old session -> issued brand new visitorId with resumed: false
      return makeJsonResponse({
        visitorId: "vis_different_B",
        token: "vtok_brand_new",
        resume: "res_new",
        resumed: false
      });
    }
    if (url.endsWith("/v1/chat/messages") && init?.method === "POST") {
      sendAttempts += 1;
      return makeJsonResponse({ error: "unauthorized" }, 401);
    }
    return makeSseResponse([]);
  };

  const provider = new NovvorMessagingProvider({
    apiBaseUrl: "https://api.menssage.test",
    widgetKey: "wk_lost",
    fetchImpl: mockFetch
  });

  await provider.connect({
    onStatusChange: (s) => {
      reportedStatus = s;
    },
    onError: (e) => {
      reportedCode = e.code;
      reportedUnsentId = e.unsentClientMessageId || "";
    }
  });

  const res = await provider.sendMessage({
    text: "Mensaje importante que no debe ir a otra sesión",
    clientMessageId: "idem-lost-99"
  });

  assert.equal(res.accepted, false);
  assert.equal(res.sessionLost, true);
  assert.equal(res.errorCode, "session_lost");
  assert.equal(sendAttempts, 1, "MUST NOT auto-resend into a different conversation when session is lost");
  assert.equal(reportedStatus, "session_lost");
  assert.equal(reportedCode, "session_lost");
  assert.equal(reportedUnsentId, "idem-lost-99");
  assert.equal(provider.isNovvorMessagingLive, false);

  provider.disconnect();
});

test("WebChat v1.6: Unauthorized origin (HTTP 403) is blocked cleanly without fallback", async () => {
  let reportedCode = "";

  const mockFetch: typeof fetch = async () => makeJsonResponse({ error: "forbidden_origin" }, 403);

  const provider = new NovvorMessagingProvider({
    apiBaseUrl: "https://api.menssage.test",
    widgetKey: "wk_cors_block",
    fetchImpl: mockFetch
  });

  await assert.rejects(
    () =>
      provider.connect({
        onError: (e) => {
          reportedCode = e.code;
        }
      }),
    /403/
  );
  assert.equal(reportedCode, "forbidden_origin");
  assert.equal(provider.isNovvorMessagingLive, false);
});

test("WebChat v1.7: HTTP 429 handles Retry-After gracefully preserving unsent clientMessageId", async () => {
  let reportedErrorCode = "";
  let reportedRetryMs = 0;

  const mockFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    if (url.endsWith("/v1/chat/wk_429/sessions")) {
      return makeJsonResponse({ visitorId: "vis_429", token: "vtok_429", resume: "res_429", resumed: false });
    }
    if (url.endsWith("/v1/chat/messages") && init?.method === "POST") {
      return makeJsonResponse({ error: "rate_limited" }, 429, { "retry-after": "7" });
    }
    return makeSseResponse([]);
  };

  const provider = new NovvorMessagingProvider({
    apiBaseUrl: "https://api.menssage.test",
    widgetKey: "wk_429",
    fetchImpl: mockFetch
  });

  await provider.connect({
    onError: (e) => {
      reportedErrorCode = e.code;
      reportedRetryMs = e.retryAfterMs || 0;
    }
  });

  const sendRes = await provider.sendMessage({
    text: "Hola",
    clientMessageId: "idem-429"
  });

  assert.equal(sendRes.accepted, false);
  assert.equal(sendRes.errorCode, "rate_limited");
  assert.equal(reportedErrorCode, "rate_limited");
  assert.equal(reportedRetryMs, 7000);

  provider.disconnect();
});

test("WebChat v1.8: disconnect() invalidates live state and reopen connect() restores SSE from last sequence cursor", async () => {
  let streamCalls = 0;
  const streamAfterCursors: string[] = [];
  const received: ProviderMessage[] = [];

  const mockFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    if (url.endsWith("/v1/chat/wk_reopen/sessions")) {
      const body = JSON.parse(String(init?.body || "{}")) as { resume?: string };
      return makeJsonResponse({
        visitorId: "vis_reopen_1",
        token: body.resume ? "vtok_reopen_2" : "vtok_reopen_1",
        resume: "res_reopen_tok",
        resumed: Boolean(body.resume)
      });
    }
    if (url.includes("/v1/chat/messages?after=")) {
      return makeJsonResponse({ messages: [] });
    }
    if (url.includes("/v1/chat/stream?after=")) {
      streamCalls += 1;
      streamAfterCursors.push(new URL(url).searchParams.get("after") || "");
      if (streamCalls === 1) {
        return makeSseResponse([
          `data: ${JSON.stringify({ id: "m-1", sequence: 1, sender: "agent", direction: "outbound", text: "Primera respuesta" })}\n\n`
        ]);
      }
      return makeSseResponse([
        `data: ${JSON.stringify({ id: "m-2", sequence: 2, sender: "human", direction: "outbound", text: "Respuesta tras reabrir" })}\n\n`
      ]);
    }
    return makeJsonResponse({}, 404);
  };

  const provider = new NovvorMessagingProvider({
    apiBaseUrl: "https://api.menssage.test",
    widgetKey: "wk_reopen",
    pollingIntervalMs: 5000,
    fetchImpl: mockFetch
  });

  await provider.connect({ onMessage: (m) => received.push(m) });
  await new Promise((r) => setTimeout(r, 25));
  assert.equal(provider.isNovvorMessagingLive, true);
  assert.equal(received.length, 1);
  assert.equal(provider.getCurrentSequence(), 1);

  // Close drawer -> disconnect() MUST invalidate live state
  provider.disconnect();
  assert.equal(provider.isNovvorMessagingLive, false);

  // Reopen drawer -> connect() MUST reopen SSE resuming from sequence=1 and receive new messages
  const reopened = await provider.connect({ onMessage: (m) => received.push(m) });
  await new Promise((r) => setTimeout(r, 25));
  assert.equal(reopened.resumed, true);
  assert.equal(reopened.isNovvorMessagingLive, true);
  assert.equal(streamCalls, 2);
  assert.deepEqual(streamAfterCursors, ["0", "1"]);
  assert.equal(received.length, 2);
  assert.equal(received[1].senderLabel, "Equipo ENIX");

  provider.disconnect();
});

test("WebChat v1.9: Reopen connect() rejects mismatched visitorId or resumed:false until explicit startNewSession()", async () => {
  let sessionCalls = 0;
  let streamCalls = 0;
  let reportedStatus = "";

  const mockFetch: typeof fetch = async (input) => {
    const url = String(input);
    if (url.endsWith("/v1/chat/wk_reopen_lost/sessions")) {
      sessionCalls += 1;
      if (sessionCalls === 1) {
        return makeJsonResponse({ visitorId: "vis_A", token: "tok_A", resume: "res_A", resumed: false });
      }
      if (sessionCalls === 2) {
        // Server lost session on reopen and returned a different visitorId with resumed: false
        return makeJsonResponse({ visitorId: "vis_B", token: "tok_B", resume: "res_B", resumed: false });
      }
      // Explicit startNewSession()
      return makeJsonResponse({ visitorId: "vis_C", token: "tok_C", resume: "res_C", resumed: false });
    }
    if (url.includes("/v1/chat/stream")) {
      streamCalls += 1;
      return makeSseResponse([]);
    }
    return makeJsonResponse({ messages: [] });
  };

  const provider = new NovvorMessagingProvider({
    apiBaseUrl: "https://api.menssage.test",
    widgetKey: "wk_reopen_lost",
    fetchImpl: mockFetch
  });

  await provider.connect({ onStatusChange: (s) => { reportedStatus = s; } });
  assert.equal(provider.getVisitorId(), "vis_A");
  provider.disconnect();

  // Reopen gets resumed:false + vis_B -> MUST NOT switch to vis_B or open SSE
  const reopenRes = await provider.connect({ onStatusChange: (s) => { reportedStatus = s; } });
  assert.equal(reopenRes.isNovvorMessagingLive, false);
  assert.equal(reportedStatus, "session_lost");
  assert.equal(provider.getVisitorId(), "vis_A", "Must NOT overwrite visitorId on failed reopen");
  assert.equal(streamCalls, 1, "Must NOT open SSE for unauthorized new visitor");

  // Only explicit user action startNewSession() opens a fresh conversation
  const fresh = await provider.startNewSession();
  assert.equal(fresh.isNovvorMessagingLive, true);
  assert.equal(fresh.visitorId, "vis_C");

  provider.disconnect();
});

test("WebChat v1.10: Customer question stays before Steve reply even if ack lacks sequence and SSE echoes out of order", async () => {
  let uiMessages: ProviderMessage[] = [];
  let emitSse: ((chunks: string[]) => void) | null = null;

  const mockFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    if (url.endsWith("/v1/chat/wk_order/sessions")) {
      return makeJsonResponse({ visitorId: "vis_ord", token: "tok_ord", resume: "res_ord", resumed: false });
    }
    if (url.endsWith("/v1/chat/messages") && init?.method === "POST") {
      return makeJsonResponse({ messageId: "srv_q1", duplicate: false });
    }
    if (url.includes("/v1/chat/stream")) {
      const encoder = new TextEncoder();
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          emitSse = (chunks: string[]) => {
            for (const c of chunks) controller.enqueue(encoder.encode(c));
            controller.close();
          };
        }
      });
      return new Response(stream, { status: 200, headers: { "content-type": "text/event-stream" } });
    }
    return makeJsonResponse({ messages: [] });
  };

  const provider = new NovvorMessagingProvider({
    apiBaseUrl: "https://api.menssage.test",
    widgetKey: "wk_order",
    fetchImpl: mockFetch
  });

  await provider.connect({
    onMessage: (m) => {
      uiMessages = reconcileIncomingMessage(uiMessages, m);
    }
  });

  // 1. Optimistic customer message added first
  uiMessages = [
    {
      id: "cli_q1",
      clientMessageId: "cli_q1",
      sender: "customer",
      direction: "inbound",
      role: "user",
      text: "¿Cómo trabajan?",
      createdAt: new Date().toISOString(),
      pending: true
    }
  ];

  // 2. POST ack associates messageId without sequence
  const ack = await provider.sendMessage({ text: "¿Cómo trabajan?", clientMessageId: "cli_q1" });
  assert.equal(ack.accepted, true);
  uiMessages = reconcileSendAck(uiMessages, "cli_q1", ack.messageId!);

  // 3. SSE delivers Steve's reply (seq 2) BEFORE customer echo (seq 1)
  emitSse!([
    `data: ${JSON.stringify({ id: "srv_a2", sequence: 2, sender: "agent", direction: "outbound", text: "Trabajamos por hitos." })}\n\n`,
    `data: ${JSON.stringify({ id: "srv_q1", clientMessageId: "cli_q1", sequence: 1, sender: "customer", direction: "inbound", text: "¿Cómo trabajan?" })}\n\n`
  ]);
  await new Promise((r) => setTimeout(r, 30));

  assert.equal(uiMessages.length, 2, "Must reconcile customer echo without duplicating");
  assert.equal(uiMessages[0].id, "srv_q1", "Customer question (seq 1) MUST appear before Steve (seq 2)");
  assert.equal(uiMessages[0].sequence, 1);
  assert.equal(uiMessages[1].id, "srv_a2");
  assert.equal(uiMessages[1].sequence, 2);

  provider.disconnect();
});

test("WebChat v1.11: Uncertain send A keeps its clientMessageId even after queued send B confirms (zero duplicate on retry)", () => {
  let uncertain: UncertainSend[] = [];

  // 1. Message A loses HTTP ack -> recorded under idA
  uncertain = recordUncertainSend(uncertain, { text: "Mensaje A", clientMessageId: "cli_A" });
  assert.equal(uncertain.length, 1);
  assert.equal(findReusableClientMessageId(uncertain, "Mensaje A"), "cli_A");

  // 2. Queued message B confirms with idB -> MUST ONLY resolve idB, NEVER erase idA
  uncertain = resolveUncertainSend(uncertain, "cli_B");
  assert.equal(uncertain.length, 1, "Confirming message B must NOT clear message A's retry key");
  assert.equal(
    findReusableClientMessageId(uncertain, "Mensaje A"),
    "cli_A",
    "Resending Mensaje A must reuse exact cli_A so Menssage deduplicates instead of creating 2 copies"
  );

  // 3. When SSE/history or retry ack finally confirms cli_A, it is cleanly removed
  uncertain = resolveUncertainSend(uncertain, "cli_A");
  assert.equal(uncertain.length, 0);
  assert.equal(findReusableClientMessageId(uncertain, "Mensaje A"), undefined);
});

test("WebChat v1.12: Late connect() response from an older sessionEpoch is discarded and never overwrites startNewSession()", async () => {
  let resolveSlowFirstConnect!: (res: Response) => void;
  let sessionCall = 0;

  const mockFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    const method = init?.method || "GET";
    if (url.endsWith("/v1/chat/wk_epoch/sessions") && method === "POST") {
      sessionCall += 1;
      if (sessionCall === 1) {
        return new Promise<Response>((resolve) => {
          resolveSlowFirstConnect = resolve;
        });
      }
      return makeJsonResponse({
        visitorId: "vis_NEW",
        token: "tok_NEW",
        resume: "res_NEW",
        resumed: false
      });
    }
    if (url.includes("/v1/chat/stream")) {
      return makeSseResponse([]);
    }
    return makeJsonResponse({ messages: [] });
  };

  const provider = new NovvorMessagingProvider({
    apiBaseUrl: "https://api.menssage.test",
    widgetKey: "wk_epoch",
    fetchImpl: mockFetch
  });

  // Start slow first connect(), then user starts a brand-new session before #1 resolves
  const slowFirstPromise = provider.connect({});
  const freshSession = await provider.startNewSession();
  assert.equal(freshSession.visitorId, "vis_NEW");

  // Now the slow first response finally arrives with stale visitorId/token
  resolveSlowFirstConnect(
    makeJsonResponse({
      visitorId: "vis_STALE",
      token: "tok_STALE",
      resume: "res_STALE",
      resumed: false
    })
  );
  await slowFirstPromise;

  assert.equal(
    provider.getVisitorId(),
    "vis_NEW",
    "Late session response MUST NOT overwrite the newer session's visitorId"
  );
  provider.disconnect();
});

test("WebChat v1.13: POST /v1/chat/messages 200 without valid messageId is treated as unconfirmed & preserves clientMessageId", async () => {
  const errors: Array<{ code: string; unsentClientMessageId?: string }> = [];

  const mockFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    const method = init?.method || "GET";
    if (url.endsWith("/v1/chat/wk_ack/sessions") && method === "POST") {
      return makeJsonResponse({ visitorId: "vis_ack", token: "tok_ack", resume: "res_ack", resumed: false });
    }
    if (url.includes("/v1/chat/stream")) {
      return makeSseResponse([]);
    }
    if (url.includes("/v1/chat/messages") && method === "POST") {
      // Malformed 200 ack missing messageId
      return makeJsonResponse({ duplicate: false }, 200);
    }
    return makeJsonResponse({ messages: [] });
  };

  const provider = new NovvorMessagingProvider({
    apiBaseUrl: "https://api.menssage.test",
    widgetKey: "wk_ack",
    fetchImpl: mockFetch
  });

  await provider.connect({
    onError: (err) => errors.push({ code: err.code, unsentClientMessageId: err.unsentClientMessageId })
  });

  const res = await provider.sendMessage({ text: "Hola", clientMessageId: "cli_missing_ack" });
  assert.equal(res.accepted, false, "200 response missing messageId must NOT be treated as accepted");
  assert.equal(res.errorCode, "http_error");
  assert.equal(errors[0]?.unsentClientMessageId, "cli_missing_ack");

  provider.disconnect();
});

// ---------------------------------------------------------------------------
// STEVE ENIX 3.0 COMMERCIAL INTELLIGENCE & ROUTING TESTS
// ---------------------------------------------------------------------------

test("Steve 3.0.1: Pure human-handoff request responds directly without generic V1 filler", () => {
  const res = processCommercialTurn(
    createEmptyBrief(),
    "Quiero hablar directo con alguien del equipo",
    { pageId: "/", isSelection: false, leadCapture: createInitialLeadCapture() }
  );
  const reply = res.reply || "";
  assert.equal(res.offerContact, true);
  assert.ok(!/primera versi[oó]n acotada/i.test(reply), "Must NOT output generic V1 filler on pure human handoff");
  assert.ok(/conect|equipo|datos|correo/i.test(reply));
});

test("Steve 3.0.2: Agency white-label inquiry routes cleanly to /partners/", () => {
  const res = processCommercialTurn(
    createEmptyBrief(),
    "Soy agencia y busco ingeniería marca blanca para clientes",
    { pageId: "/", isSelection: false, leadCapture: createInitialLeadCapture() }
  );
  assert.ok(/partners|marca blanca/i.test(res.reply || ""));
  assert.ok((res.links || []).some((l) => l.href === "/partners/"));
  assert.equal(res.offerContact, true);
});

test("Steve 3.0.3: Software rescue inquiry routes cleanly to /rescue/", () => {
  const res = processCommercialTurn(
    createEmptyBrief(),
    "Mi desarrollador abandonó el proyecto y necesitamos rescatar el sistema",
    { pageId: "/", isSelection: false, leadCapture: createInitialLeadCapture() }
  );
  assert.ok(/rescue|diagn[oó]stico|estabiliz/i.test(res.reply || ""));
  assert.ok((res.links || []).some((l) => l.href === "/rescue/"));
});

test("Steve 3.0.4: Agentic AI inquiry routes to /factory/agentic-systems/ with HITL rigor", () => {
  const res = processCommercialTurn(
    createEmptyBrief(),
    "Quiero integrar agentes de IA con RAG y aprobación humana",
    { pageId: "/", isSelection: false, leadCapture: createInitialLeadCapture() }
  );
  assert.ok(/rag|aprobaci[oó]n humana|agentic/i.test(res.reply || ""));
  assert.ok((res.links || []).some((l) => l.href === "/factory/agentic-systems/"));
});

test("Steve 3.0.5: All new ENIX 3.0 routes are registered in catalog allowlist & page context", () => {
  const newRoutes = [
    "/industries/",
    "/industries/industrial/",
    "/industries/education/",
    "/factory/",
    "/factory/agentic-systems/",
    "/growth/",
    "/experiences/",
    "/partners/",
    "/rescue/",
    "/sprints/",
    "/work/",
    "/lab/",
    "/opportunity-scan/",
    "/insights/",
    "/en/",
    "/en/factory/agentic-systems/"
  ];
  for (const r of newRoutes) {
    assert.equal(isAllowedInternalLink(r), true, `Expected ${r} in ALLOWED_INTERNAL_LINKS`);
  }
  assert.equal(normalizePageId("/factory/agentic-systems"), "/factory/agentic-systems/");
  assert.equal(normalizePageId("/partners"), "/partners/");
});
