import test from "node:test";
import assert from "node:assert/strict";
import {
  NovvorMessagingProvider,
  resolveSteveProviderConfig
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
// ANNEX 36 — NOVVOR MESSAGING ADAPTER TESTS
// ---------------------------------------------------------------------------

test("Annex 36.1: Provider config defaults strictly to 'enix' unless explicitly enabled & complete", () => {
  assert.equal(resolveSteveProviderConfig({}).activeKind, "enix");
  assert.equal(
    resolveSteveProviderConfig({ PUBLIC_STEVE_PROVIDER: "novvor-messaging" }).activeKind,
    "enix",
    "Missing base URL and widgetKey must keep ENIX default active"
  );
  const enabled = resolveSteveProviderConfig({
    PUBLIC_STEVE_PROVIDER: "novvor-messaging",
    PUBLIC_NOVVOR_API_BASE: "https://messaging.novvor.test",
    PUBLIC_NOVVOR_WIDGET_KEY: "wk_enix_web_01"
  });
  assert.equal(enabled.activeKind, "novvor-messaging");
  assert.equal(enabled.isNovvorConfigured, true);
});

test("Annex 36.2: Session bootstrap, in-memory Visitor Bearer, SSE parsing & sequence dedup", async () => {
  const seenUrls: string[] = [];
  const authHeaders: string[] = [];
  const received: Array<{ id: string; text: string; sequence?: number }> = [];

  const mockFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    seenUrls.push(url);
    const headers = new Headers(init?.headers);
    if (headers.get("authorization")) authHeaders.push(headers.get("authorization")!);

    if (url.endsWith("/v1/chat/wk_test/sessions")) {
      return makeJsonResponse({
        sessionId: "sess_01",
        token: "vtok_memory_secret_123",
        recoveryToken: "rtok_01",
        resumed: false,
        lastSequence: 1
      });
    }

    if (url.includes("/v1/chat/stream?after=")) {
      return makeSseResponse([
        `event: message\ndata: ${JSON.stringify({ id: "m-2", sequence: 2, role: "assistant", text: "Hola desde Menssage" })}\n\n`,
        // Duplicate sequence & id must be ignored cleanly
        `event: message\ndata: ${JSON.stringify({ id: "m-2", sequence: 2, role: "assistant", text: "Hola desde Menssage" })}\n\n`,
        `event: message\ndata: ${JSON.stringify({ id: "m-3", sequence: 3, role: "operator", text: "Te atiende equipo ENIX" })}\n\n`
      ]);
    }

    if (url.includes("/v1/chat/messages?after=")) {
      return makeJsonResponse({ messages: [] });
    }

    return makeJsonResponse({}, 404);
  };

  const provider = new NovvorMessagingProvider({
    apiBaseUrl: "https://messaging.novvor.test/",
    widgetKey: "wk_test",
    pollingIntervalMs: 5000,
    fetchImpl: mockFetch
  });

  assert.equal(provider.isNovvorMessagingLive, false);
  const session = await provider.connect({
    onMessage: (m) => received.push({ id: m.id, text: m.text, sequence: m.sequence })
  });

  // Give stream reader a microtask tick to finish consuming SSE chunks
  await new Promise((r) => setTimeout(r, 30));

  assert.equal(session.sessionId, "sess_01");
  assert.equal(provider.isNovvorMessagingLive, true);
  assert.equal(received.length, 2, "Duplicate SSE message must be deduplicated");
  assert.equal(received[0].text, "Hola desde Menssage");
  assert.equal(received[1].text, "Te atiende equipo ENIX");
  assert.equal(provider.getCurrentSequence(), 3);

  // Visitor token NEVER appears in URL query params, ONLY in Authorization Bearer header
  for (const u of seenUrls) {
    assert.ok(!u.includes("vtok_memory_secret_123"), "Bearer token must never leak in URL");
  }
  assert.ok(authHeaders.some((h) => h === "Bearer vtok_memory_secret_123"));

  provider.disconnect();
});

test("Annex 36.3: Resumed session hydrates history via GET /v1/chat/messages?after=0&limit=50", async () => {
  let historyCalled = false;
  const received: string[] = [];

  const mockFetch: typeof fetch = async (input) => {
    const url = String(input);
    if (url.endsWith("/v1/chat/wk_resume/sessions")) {
      return makeJsonResponse({
        sessionId: "sess_resumed",
        token: "vtok_resume",
        resumed: true
      });
    }
    if (url.includes("/v1/chat/messages?after=0&limit=50")) {
      historyCalled = true;
      return makeJsonResponse({
        messages: [
          { id: "h-1", sequence: 1, role: "user", text: "Hola" },
          { id: "h-2", sequence: 2, role: "assistant", text: "Retomemos tu proyecto" }
        ]
      });
    }
    if (url.includes("/v1/chat/stream")) {
      return makeSseResponse([]);
    }
    return makeJsonResponse({}, 404);
  };

  const provider = new NovvorMessagingProvider({
    apiBaseUrl: "https://messaging.novvor.test",
    widgetKey: "wk_resume",
    fetchImpl: mockFetch
  });

  const sess = await provider.connect({
    onMessage: (m) => received.push(m.text)
  });

  assert.equal(sess.resumed, true);
  assert.equal(historyCalled, true);
  assert.deepEqual(received, ["Hola", "Retomemos tu proyecto"]);
  assert.equal(provider.getCurrentSequence(), 2);

  provider.disconnect();
});

test("Annex 36.4: HTTP 401 refreshes Visitor Bearer with recoveryToken & retries send with SAME idempotent clientMessageId", async () => {
  let sessionCalls = 0;
  let sendAttempts = 0;
  const sentClientIds: string[] = [];
  const recoveryTokensSent: Array<string | undefined> = [];

  const mockFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    if (url.endsWith("/v1/chat/wk_401/sessions")) {
      sessionCalls += 1;
      const body = JSON.parse(String(init?.body || "{}")) as { recoveryToken?: string };
      recoveryTokensSent.push(body.recoveryToken);
      return makeJsonResponse({
        sessionId: "sess_401",
        token: sessionCalls === 1 ? "vtok_expired" : "vtok_fresh",
        recoveryToken: "rtok_persisted_in_mem",
        resumed: sessionCalls > 1
      });
    }

    if (url.endsWith("/v1/chat/messages") && init?.method === "POST") {
      sendAttempts += 1;
      const body = JSON.parse(String(init?.body || "{}")) as { clientMessageId: string };
      sentClientIds.push(body.clientMessageId);
      const auth = new Headers(init?.headers).get("authorization");
      if (auth === "Bearer vtok_expired") {
        return makeJsonResponse({ error: "token_expired" }, 401);
      }
      return makeJsonResponse({ id: "srv-msg-10", sequence: 10 });
    }

    if (url.includes("/v1/chat/messages?after=")) {
      return makeJsonResponse({ messages: [] });
    }

    return makeSseResponse([]);
  };

  const provider = new NovvorMessagingProvider({
    apiBaseUrl: "https://messaging.novvor.test",
    widgetKey: "wk_401",
    fetchImpl: mockFetch
  });

  await provider.connect();
  const res = await provider.sendMessage({
    text: "Queremos cotizar un portal",
    clientMessageId: "idem-stable-42",
    pageId: "/factory/"
  });

  assert.equal(res.accepted, true);
  assert.equal(res.messageId, "srv-msg-10");
  assert.equal(sendAttempts, 2);
  assert.deepEqual(sentClientIds, ["idem-stable-42", "idem-stable-42"]);
  assert.equal(recoveryTokensSent[1], "rtok_persisted_in_mem");

  provider.disconnect();
});

test("Annex 36.5: HTTP 429 handles Retry-After gracefully without duplicate fallback", async () => {
  let reportedErrorCode = "";
  let reportedRetryMs = 0;

  const mockFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    if (url.endsWith("/v1/chat/wk_429/sessions")) {
      return makeJsonResponse({ sessionId: "sess_429", token: "vtok_429" });
    }
    if (url.endsWith("/v1/chat/messages") && init?.method === "POST") {
      return makeJsonResponse({ error: "rate_limited" }, 429, { "retry-after": "7" });
    }
    return makeSseResponse([]);
  };

  const provider = new NovvorMessagingProvider({
    apiBaseUrl: "https://messaging.novvor.test",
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
    clientMessageId: "idem-429",
    pageId: "/"
  });

  assert.equal(sendRes.accepted, false);
  assert.equal(sendRes.errorCode, "rate_limited");
  assert.equal(reportedErrorCode, "rate_limited");
  assert.equal(reportedRetryMs, 7000);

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
