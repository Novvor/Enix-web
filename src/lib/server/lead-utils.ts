import { getRedisClient } from "@/lib/redis";

export const ALLOWED_ORIGINS = [
  "https://www.enix.studio",
  "https://enix.studio",
  "http://localhost:4321",
  "http://localhost:4322",
  "http://localhost:4324",
  "http://localhost:4325",
  "http://127.0.0.1:4321",
  "http://127.0.0.1:4322",
  "http://127.0.0.1:4325"
];

const memoryIdempotency = new Map<string, { referenceId: string; createdAt: number }>();
const memoryRateLimits = new Map<string, { count: number; resetAt: number }>();

export function isAllowedOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  if (ALLOWED_ORIGINS.includes(origin)) return true;
  if (/^https:\/\/enix-[a-z0-9-]+-danifronters-projects\.vercel\.app$/.test(origin)) {
    return true;
  }
  return false;
}

export function getClientIp(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local"
  );
}

export function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex, nofollow"
    }
  });
}

export function sanitizeText(value: unknown, maxLen = 500): string {
  return String(value ?? "")
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, maxLen);
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

export interface LeadAttribution {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
}

export function sanitizeAttribution(raw: unknown): LeadAttribution {
  if (!raw || typeof raw !== "object") return {};
  const obj = raw as Record<string, unknown>;
  const out: LeadAttribution = {};
  const src = sanitizeText(obj.utm_source, 80);
  const med = sanitizeText(obj.utm_medium, 80);
  const cmp = sanitizeText(obj.utm_campaign, 100);
  if (src) out.utm_source = src;
  if (med) out.utm_medium = med;
  if (cmp) out.utm_campaign = cmp;
  return out;
}

export async function checkRateLimit(scope: string, ip: string, maxPerMinute = 5): Promise<boolean> {
  const redis = getRedisClient();
  if (redis) {
    try {
      const key = `enix:${scope}:rate:${ip}`;
      const count = await redis.incr(key);
      if (count === 1) await redis.expire(key, 60);
      return count > maxPerMinute;
    } catch {
      // Fall through to local memory guard if Redis temporarily fails
    }
  }
  const mapKey = `${scope}:${ip}`;
  const now = Date.now();
  const record = memoryRateLimits.get(mapKey);
  if (!record || now > record.resetAt) {
    memoryRateLimits.set(mapKey, { count: 1, resetAt: now + 60_000 });
    return false;
  }
  record.count += 1;
  return record.count > maxPerMinute;
}

export async function getIdempotentRef(scope: string, key: string): Promise<string | null> {
  const redis = getRedisClient();
  if (redis) {
    try {
      const val = await redis.get<string>(`enix:${scope}:idem:${key}`);
      if (typeof val === "string" && val) return val;
    } catch {
      // fall through
    }
  }
  const existing = memoryIdempotency.get(`${scope}:${key}`);
  if (existing && Date.now() - existing.createdAt < 30 * 60_000) {
    return existing.referenceId;
  }
  return null;
}

export async function saveIdempotentRef(scope: string, key: string, referenceId: string): Promise<void> {
  memoryIdempotency.set(`${scope}:${key}`, { referenceId, createdAt: Date.now() });
  const redis = getRedisClient();
  if (redis) {
    try {
      await redis.set(`enix:${scope}:idem:${key}`, referenceId, { ex: 1800 });
    } catch {
      // non-fatal
    }
  }
}

export async function persistLeadRecord(
  prefix: string,
  referenceId: string,
  payload: Record<string, unknown>
): Promise<boolean> {
  const redis = getRedisClient();
  if (!redis) return false;
  try {
    await redis.set(
      `enix:${prefix}:${referenceId}`,
      JSON.stringify({
        referenceId,
        receivedAt: new Date().toISOString(),
        ...payload
      }),
      { ex: 60 * 60 * 24 * 90 }
    );
    return true;
  } catch {
    return false;
  }
}
