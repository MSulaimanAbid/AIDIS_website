/**
 * @file Rate limiting for public submissions, and the client-address helper it uses.
 *
 * Why it exists: stops one network address from flooding the inquiry form;
 * the counts live in PostgreSQL so every app instance shares them.
 */
import "server-only";
import type { Pool } from "pg";

/** Allowed, or refused with how many seconds until the window resets. */
export type RateLimitResult = { allowed: true } | { allowed: false; retryAfterSeconds: number };

/**
 * Shared fixed-window limiter stored in PostgreSQL so every app instance sees the same counts.
 * Roadmap §10.1 starting point: five inquiries per ten minutes per network address.
 *
 * Input: `pool`; `bucket`, what is being limited (e.g. "inquiry:<address>");
 * options `max` (default 5), `windowSeconds` (default 600) and `now` (for tests).
 * Output: `{ allowed: true }`, or `{ allowed: false, retryAfterSeconds }` (at least 1).
 *
 * Why: counts this hit and says whether it is over the limit, in one atomic query.
 */
export async function hitRateLimit(
  pool: Pool,
  bucket: string,
  { max = 5, windowSeconds = 600, now = new Date() } = {},
): Promise<RateLimitResult> {
  const windowMs = windowSeconds * 1000;
  // Round down to the start of the current fixed window.
  const windowStart = new Date(Math.floor(now.getTime() / windowMs) * windowMs);
  // Insert-or-increment, returning the new count; safe when requests arrive at the same time.
  const { rows } = await pool.query<{ hits: number }>(
    `INSERT INTO rate_limits (bucket, window_start, hits) VALUES ($1, $2, 1)
     ON CONFLICT (bucket, window_start) DO UPDATE SET hits = rate_limits.hits + 1
     RETURNING hits`,
    [bucket, windowStart],
  );
  if (rows[0].hits <= max) return { allowed: true };
  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((windowStart.getTime() + windowMs - now.getTime()) / 1000),
  );
  return { allowed: false, retryAfterSeconds };
}

/**
 * Client network address from the proxy header. The app must run behind a proxy/CDN that sets
 * X-Forwarded-For (all supported hosts do); the left-most entry is the original client.
 *
 * Input: `headers`, the request headers.
 * Output: the address string, falling back to X-Real-IP, then "unknown".
 *
 * Why: the rate limit is per client address.
 */
export function clientAddress(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip")?.trim() || "unknown";
}
