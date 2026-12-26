/**
 * @file Hashing and random-reference helpers for inquiries.
 *
 * What it does: builds a stable JSON form of a value, hashes it with SHA-256,
 * creates public references like "AID-7KQ3-XY9P" and checks Idempotency-Keys.
 *
 * Why it exists: the inquiry API needs to tell an identical retry from an
 * edited one (same key, different body) and give visitors a readable reference.
 */
import "server-only";
import { createHash, randomBytes } from "node:crypto";

/**
 * JSON with sorted keys and undefined values dropped, so equal payloads hash identically.
 *
 * Input: `value`, any JSON-like value.
 * Output: a JSON string with object keys in sorted order (arrays keep their order).
 *
 * Why: `JSON.stringify` follows key insertion order, so two equal objects could
 * otherwise produce different hashes.
 */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    // Plain code-point comparison, so the order does not depend on the locale.
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`).join(",")}}`;
}

/**
 * Hashes text with SHA-256.
 *
 * Input: `text`. Output: the hash as a 64-character hex string.
 * Why: a short, fixed-size fingerprint that is safe to store.
 */
export function sha256(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

/**
 * Fingerprint of a validated inquiry.
 *
 * Input: `normalized`, the cleaned inquiry data.
 * Output: the SHA-256 of its canonical JSON.
 * Why: stored with the Idempotency-Key to detect a reused key with a different body.
 */
export const payloadDigest = (normalized: unknown) => sha256(canonicalJson(normalized));

// Crockford base32 without I, L, O, U — unambiguous when read aloud or typed.
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

/**
 * Opaque public reference like "AID-7KQ3-XY9P" (40 bits of randomness).
 *
 * Input: none. Output: a new reference string.
 * Why: visitors can quote it to staff without exposing the internal row id.
 */
export function newPublicRef(): string {
  const bytes = randomBytes(8);
  // 256 is a multiple of 32, so `b % 32` picks every character equally often.
  const chars = Array.from(bytes, (b) => ALPHABET[b % 32]);
  return `AID-${chars.slice(0, 4).join("")}-${chars.slice(4, 8).join("")}`;
}

/**
 * Checks an Idempotency-Key header value.
 *
 * Input: `key`, the header value (may be missing).
 * Output: true if it is 8–128 characters of letters, digits, "_" or "-".
 * Why: rejects missing or odd keys before they are stored.
 */
export const isValidRequestKey = (key: string | null | undefined): key is string =>
  !!key && /^[A-Za-z0-9_-]{8,128}$/.test(key);
