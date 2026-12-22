import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/*
 * Stateless signed session token: base64url(JSON payload) + "." + base64url(HMAC-SHA256).
 * It carries only the identity-provider subject and expiry; role and active status are read from
 * the database on every request, so deactivating a staff member takes effect immediately.
 */

export const SESSION_COOKIE = "aidis_staff_session";
export const SESSION_TTL_SECONDS = 8 * 60 * 60;

export type SessionPayload = { sub: string; iat: number; exp: number };

const b64url = (buf: Buffer | string) => Buffer.from(buf).toString("base64url");
const sign = (data: string, secret: string) => createHmac("sha256", secret).update(data).digest();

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

export function verifySessionToken(
  token: string | undefined,
  secret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): SessionPayload | null {
  if (!token) return null;
  const [body, signature, extra] = token.split(".");
  if (!body || !signature || extra !== undefined) return null;
  const expected = sign(body, secret);
  const given = Buffer.from(signature, "base64url");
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
