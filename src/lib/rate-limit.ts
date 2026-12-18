import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { getDb } from "@/lib/db";
import { getIpHashSalt } from "@/lib/env";

// Fixed-window rate limiting stored in `rate_limits` (no external service, PRD 6.2).
// IPs are only ever stored as salted hashes (PRD 5.1 FR-05, 9.3).

export function hashIp(ip: string): string {
  return createHash("sha256").update(`${getIpHashSalt()}:${ip}`).digest("hex");
}

export async function getClientIpHash(): Promise<string> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  return hashIp(ip);
}

export type RateLimitResult = { ok: boolean; remaining: number; retryAfterSeconds: number };

/** Counts one hit for `key`; atomic, so concurrent requests cannot slip past the limit. */
export async function consumeRateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  const rows = await getDb().$queryRaw<{ count: number; window_start: Date }[]>`
    INSERT INTO rate_limits (key, count, window_start, updated_at)
    VALUES (${key}, 1, now(), now())
    ON CONFLICT (key) DO UPDATE SET
      count = CASE WHEN rate_limits.window_start <= now() - make_interval(secs => ${windowSeconds})
                   THEN 1 ELSE rate_limits.count + 1 END,
      window_start = CASE WHEN rate_limits.window_start <= now() - make_interval(secs => ${windowSeconds})
                          THEN now() ELSE rate_limits.window_start END,
      updated_at = now()
    RETURNING count, window_start`;

  const row = rows[0];
  if (!row) return { ok: true, remaining: limit - 1, retryAfterSeconds: 0 };
  const count = Number(row.count);
  const resetAt = row.window_start.getTime() + windowSeconds * 1000;
  return {
    ok: count <= limit,
    remaining: Math.max(0, limit - count),
    retryAfterSeconds: Math.max(0, Math.ceil((resetAt - Date.now()) / 1000)),
  };
}
