/**
 * @file Unit tests for the privacy rules in lib/analytics.
 *
 * What it does: checks that URLs sent to analytics keep only utm_* tags and
 * that tracking is a safe no-op on the server.
 *
 * Why it exists: page URLs can carry personal data (for example an email in a
 * query string), which must never reach the analytics provider.
 */
import { describe, expect, it } from "vitest";
import { sanitizeUrl, track } from "@/lib/analytics";

// Checks what lib/analytics lets through to the analytics provider.
describe("analytics privacy", () => {
  // Proves other query parameters (like an email) and #fragments are removed.
  it("keeps only utm_* parameters and drops fragments", () => {
    expect(
      sanitizeUrl("https://aidis.example/contact?service=ai&email=a%40b.com&utm_source=x#form"),
    ).toBe("https://aidis.example/contact?utm_source=x");
    expect(sanitizeUrl("https://aidis.example/work/bookflow")).toBe(
      "https://aidis.example/work/bookflow",
    );
  });

  // Proves bad or missing input gives undefined instead of throwing.
  it("drops values that are not valid URLs and leaves non-strings alone", () => {
    expect(sanitizeUrl("not a url")).toBeUndefined();
    expect(sanitizeUrl(undefined)).toBeUndefined();
  });

  // Proves track() is safe to call where there is no window (Node/server).
  it("does nothing outside a browser", () => {
    expect(() => track({ name: "contact_start" })).not.toThrow();
  });
});
