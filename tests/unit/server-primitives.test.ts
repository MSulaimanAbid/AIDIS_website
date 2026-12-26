/**
 * @file Unit tests for small server building blocks.
 *
 * What it does: checks session tokens, payload digests and references,
 * staff time formatting, inbox pagination cursors and the database TLS URL fix.
 *
 * Why it exists: these helpers protect sign-in, duplicate detection and the
 * database connection, so their edge cases are tested directly.
 */
import { withVerifiedTls } from "@/lib/db-url";
import { describe, expect, it } from "vitest";
import { canonicalJson, isValidRequestKey, newPublicRef, payloadDigest } from "@/lib/server/digest";
import { createSessionToken, SESSION_TTL_SECONDS, verifySessionToken } from "@/lib/server/session";
import {
  decodeCursor,
  encodeCursor,
  formatStaffTime,
  parseStaffLocalTime,
} from "@/lib/inbox-shared";

// A fake signing secret, only for these tests.
const SECRET = "unit-test-secret-that-is-long-enough-123";

// Checks signed staff session tokens (lib/server/session).
describe("session tokens", () => {
  // Proves a token verifies before its TTL and fails exactly at expiry (times in seconds).
  it("round-trips a subject and expires after the TTL", () => {
    const token = createSessionToken("dev:owner", SECRET, 1_000);
    expect(verifySessionToken(token, SECRET, 1_001)?.sub).toBe("dev:owner");
    expect(verifySessionToken(token, SECRET, 1_000 + SESSION_TTL_SECONDS)).toBeNull();
  });

  // Proves a forged payload, wrong secret or malformed token is rejected.
  it("rejects tampered payloads, wrong secrets and malformed tokens", () => {
    const token = createSessionToken("dev:member", SECRET, 1_000);
    const [, sig] = token.split(".");
    // Reuse the real signature on a different payload (claiming the owner).
    const forged = `${Buffer.from(JSON.stringify({ sub: "dev:owner", iat: 1000, exp: 9e9 })).toString("base64url")}.${sig}`;
    expect(verifySessionToken(forged, SECRET, 1_001)).toBeNull();
    expect(verifySessionToken(token, `${SECRET}x`, 1_001)).toBeNull();
    expect(verifySessionToken("abc", SECRET)).toBeNull();
    expect(verifySessionToken(`${token}.extra`, SECRET)).toBeNull();
    expect(verifySessionToken(undefined, SECRET)).toBeNull();
  });
});

// Checks lib/server/digest.
describe("digests and references", () => {
  // Proves the same data in any key order gives the same digest, so retries match.
  it("is independent of key order", () => {
    expect(canonicalJson({ b: 1, a: { d: 2, c: 3 } })).toBe(
      canonicalJson({ a: { c: 3, d: 2 }, b: 1 }),
    );
    expect(payloadDigest({ a: 1, b: 2 })).toBe(payloadDigest({ b: 2, a: 1 }));
    expect(payloadDigest({ a: 1 })).not.toBe(payloadDigest({ a: 2 }));
  });

  // Proves reference format (no easily confused letters) and request-key rules.
  it("generates readable references and validates request keys", () => {
    expect(newPublicRef()).toMatch(/^AID-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/);
    expect(isValidRequestKey("abcDEF12-_")).toBe(true);
    expect(isValidRequestKey("short")).toBe(false);
    expect(isValidRequestKey("has space 123")).toBe(false);
    expect(isValidRequestKey(null)).toBe(false);
  });
});

// Checks lib/inbox-shared.
describe("staff time and cursors", () => {
  // Proves times show and parse in PKT (UTC+5).
  it("shows and parses Pakistan time", () => {
    const at = new Date("2026-03-01T07:30:00Z");
    expect(formatStaffTime(at)).toContain("12:30");
    expect(formatStaffTime(at)).toContain("PKT");
    expect(parseStaffLocalTime("2026-03-01T12:30")?.toISOString()).toBe(at.toISOString());
    expect(parseStaffLocalTime("not a date")).toBeNull();
  });

  // Proves a cursor decodes back to itself and junk decodes to null.
  it("round-trips pagination cursors and rejects junk", () => {
    const cursor = {
      createdAt: "2026-03-01T07:30:00.000Z",
      id: "00000000-0000-4000-8000-000000000000",
    };
    expect(decodeCursor(encodeCursor(cursor))).toEqual(cursor);
    expect(decodeCursor("%%%")).toBeNull();
  });
});

// Checks lib/db-url.
describe("withVerifiedTls", () => {
  // Proves sslmode=require becomes verify-full and URLs without sslmode are unchanged.
  it("upgrades weak or ambiguous sslmode values to verify-full and leaves others alone", () => {
    expect(withVerifiedTls("postgres://u:p@h/db?sslmode=require&channel_binding=require")).toBe(
      "postgres://u:p@h/db?sslmode=verify-full&channel_binding=require",
    );
    expect(withVerifiedTls("postgres://u:p@localhost:5432/db")).toBe(
      "postgres://u:p@localhost:5432/db",
    );
  });
});
