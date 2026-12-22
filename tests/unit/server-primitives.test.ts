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

const SECRET = "unit-test-secret-that-is-long-enough-123";

describe("session tokens", () => {
  it("round-trips a subject and expires after the TTL", () => {
    const token = createSessionToken("dev:owner", SECRET, 1_000);
    expect(verifySessionToken(token, SECRET, 1_001)?.sub).toBe("dev:owner");
    expect(verifySessionToken(token, SECRET, 1_000 + SESSION_TTL_SECONDS)).toBeNull();
  });

  it("rejects tampered payloads, wrong secrets and malformed tokens", () => {
    const token = createSessionToken("dev:member", SECRET, 1_000);
    const [, sig] = token.split(".");
    const forged = `${Buffer.from(JSON.stringify({ sub: "dev:owner", iat: 1000, exp: 9e9 })).toString("base64url")}.${sig}`;
    expect(verifySessionToken(forged, SECRET, 1_001)).toBeNull();
    expect(verifySessionToken(token, `${SECRET}x`, 1_001)).toBeNull();
    expect(verifySessionToken("abc", SECRET)).toBeNull();
    expect(verifySessionToken(`${token}.extra`, SECRET)).toBeNull();
    expect(verifySessionToken(undefined, SECRET)).toBeNull();
  });
});

describe("digests and references", () => {
  it("is independent of key order", () => {
    expect(canonicalJson({ b: 1, a: { d: 2, c: 3 } })).toBe(
      canonicalJson({ a: { c: 3, d: 2 }, b: 1 }),
    );
    expect(payloadDigest({ a: 1, b: 2 })).toBe(payloadDigest({ b: 2, a: 1 }));
    expect(payloadDigest({ a: 1 })).not.toBe(payloadDigest({ a: 2 }));
  });

  it("generates readable references and validates request keys", () => {
    expect(newPublicRef()).toMatch(/^AID-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/);
    expect(isValidRequestKey("abcDEF12-_")).toBe(true);
    expect(isValidRequestKey("short")).toBe(false);
    expect(isValidRequestKey("has space 123")).toBe(false);
    expect(isValidRequestKey(null)).toBe(false);
  });
});

describe("staff time and cursors", () => {
  it("shows and parses Pakistan time", () => {
    const at = new Date("2026-03-01T07:30:00Z");
    expect(formatStaffTime(at)).toContain("12:30");
    expect(formatStaffTime(at)).toContain("PKT");
    expect(parseStaffLocalTime("2026-03-01T12:30")?.toISOString()).toBe(at.toISOString());
    expect(parseStaffLocalTime("not a date")).toBeNull();
  });

  it("round-trips pagination cursors and rejects junk", () => {
    const cursor = {
      createdAt: "2026-03-01T07:30:00.000Z",
      id: "00000000-0000-4000-8000-000000000000",
    };
    expect(decodeCursor(encodeCursor(cursor))).toEqual(cursor);
    expect(decodeCursor("%%%")).toBeNull();
  });
});

describe("withVerifiedTls", () => {
  it("upgrades weak or ambiguous sslmode values to verify-full and leaves others alone", () => {
    expect(withVerifiedTls("postgres://u:p@h/db?sslmode=require&channel_binding=require")).toBe(
      "postgres://u:p@h/db?sslmode=verify-full&channel_binding=require",
    );
    expect(withVerifiedTls("postgres://u:p@localhost:5432/db")).toBe(
      "postgres://u:p@localhost:5432/db",
    );
  });
});
