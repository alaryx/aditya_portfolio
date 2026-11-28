import { keyedHash } from "@/lib/crypto";
import { db } from "@/lib/db";

export type RateLimitResult = { ok: true } | { ok: false; retryAfterSeconds: number };

/**
 * Sliding-window limiter backed by PostgreSQL, so it works across serverless
 * instances. Keys are HMAC-hashed before storage.
 */
export async function rateLimit(bucket: string, identifier: string, limit: number, windowMs: number): Promise<RateLimitResult> {
  const key = keyedHash(`${bucket}:${identifier}`);
  const since = new Date(Date.now() - windowMs);

  const [count, oldest] = await db.$transaction([
    db.rateLimitEvent.count({ where: { bucket, key, createdAt: { gte: since } } }),
    db.rateLimitEvent.findFirst({
      where: { bucket, key, createdAt: { gte: since } },
      orderBy: { createdAt: "asc" },
      select: { createdAt: true },
    }),
  ]);

  if (count >= limit) {
    const resetAt = (oldest?.createdAt.getTime() ?? Date.now()) + windowMs;
    return { ok: false, retryAfterSeconds: Math.max(1, Math.ceil((resetAt - Date.now()) / 1000)) };
  }

  await db.rateLimitEvent.create({ data: { bucket, key } });
  // Opportunistic cleanup of this key's expired events.
  await db.rateLimitEvent.deleteMany({ where: { bucket, key, createdAt: { lt: since } } });
  return { ok: true };
}

/** Checks a limit without recording an event (used for failure-only counting, e.g. logins). */
export async function checkRateLimit(bucket: string, identifier: string, limit: number, windowMs: number): Promise<RateLimitResult> {
  const key = keyedHash(`${bucket}:${identifier}`);
  const since = new Date(Date.now() - windowMs);
  const events = await db.rateLimitEvent.findMany({
    where: { bucket, key, createdAt: { gte: since } },
    orderBy: { createdAt: "asc" },
    select: { createdAt: true },
    take: limit,
  });
  if (events.length < limit) return { ok: true };
  const resetAt = events[0].createdAt.getTime() + windowMs;
  return { ok: false, retryAfterSeconds: Math.max(1, Math.ceil((resetAt - Date.now()) / 1000)) };
}

/** Records one event for a key (e.g. a failed login). */
export async function recordRateLimitEvent(bucket: string, identifier: string) {
  await db.rateLimitEvent.create({ data: { bucket, key: keyedHash(`${bucket}:${identifier}`) } });
}

/** Clears a key's events, e.g. after a successful login. */
export async function resetRateLimit(bucket: string, identifier: string) {
  await db.rateLimitEvent.deleteMany({ where: { bucket, key: keyedHash(`${bucket}:${identifier}`) } });
}

/** Best-effort client IP from proxy headers (Vercel sets x-forwarded-for). Only ever used hashed. */
export function clientIp(headers: Headers) {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || "unknown";
}
