import "server-only";
import { createHash, randomBytes } from "node:crypto";

/** JSON with sorted keys and undefined values dropped, so equal payloads hash identically. */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`).join(",")}}`;
}

export function sha256(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

export const payloadDigest = (normalized: unknown) => sha256(canonicalJson(normalized));

// Crockford base32 without I, L, O, U — unambiguous when read aloud or typed.
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

/** Opaque public reference like "AID-7KQ3-XY9P" (40 bits of randomness). */
export function newPublicRef(): string {
  const bytes = randomBytes(8);
  const chars = Array.from(bytes, (b) => ALPHABET[b % 32]);
  return `AID-${chars.slice(0, 4).join("")}-${chars.slice(4, 8).join("")}`;
}

export const isValidRequestKey = (key: string | null | undefined): key is string =>
  !!key && /^[A-Za-z0-9_-]{8,128}$/.test(key);
