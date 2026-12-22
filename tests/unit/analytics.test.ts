import { describe, expect, it } from "vitest";
import { sanitizeUrl, track } from "@/lib/analytics";

describe("analytics privacy", () => {
  it("keeps only utm_* parameters and drops fragments", () => {
    expect(
      sanitizeUrl("https://aidis.example/contact?service=ai&email=a%40b.com&utm_source=x#form"),
    ).toBe("https://aidis.example/contact?utm_source=x");
    expect(sanitizeUrl("https://aidis.example/work/bookflow")).toBe(
      "https://aidis.example/work/bookflow",
    );
  });

  it("drops values that are not valid URLs and leaves non-strings alone", () => {
    expect(sanitizeUrl("not a url")).toBeUndefined();
    expect(sanitizeUrl(undefined)).toBeUndefined();
  });

  it("does nothing outside a browser", () => {
    expect(() => track({ name: "contact_start" })).not.toThrow();
  });
});
