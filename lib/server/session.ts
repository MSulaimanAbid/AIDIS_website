/**
 * @file Signed session tokens for the development staff sign-in.
 *
 * What it does: creates and verifies a stateless signed session token:
 * base64url(JSON payload) + "." + base64url(HMAC-SHA256).
 *
 * Why it exists: it carries only the identity-provider subject and expiry;
 * role and active status are read from the database on every request, so
 * deactivating a staff member takes effect immediately.
 */
import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/** Cookie name for the session. */
export const SESSION_COOKIE = "aidis_staff_session";
/** Sessions last 8 hours. */
export const SESSION_TTL_SECONDS = 8 * 60 * 60;

/** Token contents: subject, issued-at and expiry (Unix seconds). */
export type SessionPayload = { sub: string; iat: number; exp: number };

// Base64url-encode a buffer or string (URL- and cookie-safe).
const b64url = (buf: Buffer | string) => Buffer.from(buf).toString("base64url");
// HMAC-SHA256 signature of `data` with the session secret.
const sign = (data: string, secret: string) => createHmac("sha256", secret).update(data).digest();

/**
 * Creates a signed session token.
 *
 * Input: `subject`, the identity (e.g. "dev:owner"); `secret`, SESSION_SECRET;
 * `nowSeconds`, the current time (overridable for tests).
 * Output: the token string "payload.signature", valid for SESSION_TTL_SECONDS.
 *
 * Why: the signature lets the server trust the cookie without storing sessions.
 */
export function createSessionToken(
  subject: string,
  secret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): string {
  const payload: SessionPayload = {
    sub: subject,
    iat: nowSeconds,
    exp: nowSeconds + SESSION_TTL_SECONDS,
  };
  const body = b64url(JSON.stringify(payload));
  return `${body}.${b64url(sign(body, secret))}`;
}

/**
 * Checks a session token.
 *
 * Input: `token`, the cookie value (may be missing); `secret`; `nowSeconds` (for tests).
 * Output: the payload if the token is well-formed, correctly signed and not
 * expired; otherwise null.
 *
 * Why: any tampering, wrong secret or expiry must be treated as "signed out".
 */
export function verifySessionToken(
  token: string | undefined,
  secret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): SessionPayload | null {
  if (!token) return null;
  // Exactly two parts: payload and signature.
  const [body, signature, extra] = token.split(".");
  if (!body || !signature || extra !== undefined) return null;
  const expected = sign(body, secret);
  const given = Buffer.from(signature, "base64url");
  // Constant-time comparison so the signature cannot be guessed byte by byte from timing.
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as SessionPayload;
    if (typeof payload.sub !== "string" || typeof payload.exp !== "number") return null;
    if (payload.exp <= nowSeconds) return null;
    return payload;
  } catch {
    return null;
  }
}
