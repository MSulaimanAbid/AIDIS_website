/**
 * @file Unit tests for the pre-launch additions: the Thank-you page's reference check, the
 * structured data and the FAQ content.
 *
 * Why: the Thank-you page must accept every real reference and nothing else, the structured
 * data must only repeat the site's own facts, and the FAQ must stay complete.
 */
import { describe, expect, it } from "vitest";
import { organizationGraph } from "@/components/seo/StructuredData";
import { faq } from "@/content/faq";
import { isPublicReference } from "@/lib/inquiry-reference";
import { newPublicRef } from "@/lib/server/digest";
import { site } from "@/lib/site";

describe("isPublicReference", () => {
  // Proves every reference the server can create is shown on the Thank-you page.
  it("accepts references made by newPublicRef", () => {
    for (let i = 0; i < 200; i++) expect(isPublicReference(newPublicRef())).toBe(true);
  });

  // Proves arbitrary text from the address bar is never displayed.
  it("rejects anything else", () => {
    for (const bad of [
      "",
      "AID-1234",
      "aid-ABCD-EFGH",
      "AID-ABCD-EFGI",
      "<script>",
      "AID-ABCD-EFGH ",
    ]) {
      expect(isPublicReference(bad), bad).toBe(false);
    }
  });
});

describe("structured data", () => {
  // Proves the Organization entry uses the site's own facts and invents nothing extra.
  it("describes the organisation from lib/site.ts only", () => {
    const graph = organizationGraph()["@graph"];
    const org = graph[0];
    expect(org["@type"]).toBe("Organization");
    expect(org.name).toBe(site.name);
    expect(org.alternateName).toBe(site.fullName);
    expect(org.email).toBe(site.email);
    expect(org.slogan).toBe(site.tagline);
    for (const invented of ["aggregateRating", "review", "address", "telephone", "foundingDate"]) {
      expect(org, invented).not.toHaveProperty(invented);
    }
    expect(graph[1].publisher).toEqual({ "@id": org["@id"] });
  });
});

describe("FAQ", () => {
  // Proves each FAQ entry has a question, an answer and a recorded source for review.
  it("has a question, answer and source for every entry", () => {
    expect(faq.length).toBeGreaterThan(0);
    for (const item of faq) {
      expect(item.question.trim(), "question").not.toBe("");
      expect(item.answer.trim(), item.question).not.toBe("");
      expect(item.source.trim(), item.question).not.toBe("");
    }
  });
});
