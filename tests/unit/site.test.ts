import { describe, expect, it } from "vitest";
import { footerCompanyNav, primaryAction, primaryNav, site } from "@/lib/site";

/*
 * lib/site.ts after the Dec 2026 redesign: `tagline` is the official brand tagline (company
 * profile) and `headline` the homepage H1; the old `supportingTagline` key is gone, and Privacy
 * moved from the footer's Company list to its bottom bar.
 */
describe("site facts", () => {
  it("names the official tagline and the homepage headline", () => {
    expect(site.tagline).toBe("Smart Decisions. Smart Solutions.");
    expect(site.headline).toBe("Your Business. Smarter with AI.");
    expect(site).not.toHaveProperty("supportingTagline");
  });

  it("keeps the header navigation and the one primary action", () => {
    expect(primaryNav.map((i) => [i.label, i.href])).toEqual([
      ["Home", "/"],
      ["About", "/about"],
      ["Services", "/services"],
      ["Work", "/work"],
    ]);
    expect(primaryAction).toEqual({ href: "/contact", label: "Discuss a project" });
  });

  it("lists Work, About and Contact in the footer's Company column, without Privacy", () => {
    expect(footerCompanyNav.map((i) => i.label)).toEqual(["Work", "About AIDIS", "Contact"]);
    expect(footerCompanyNav.some((i) => i.href === "/privacy")).toBe(false);
  });
});
