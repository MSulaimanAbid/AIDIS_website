/**
 * @file Unit tests for the site-wide facts and navigation (lib/site).
 *
 * What it does: checks the tagline, homepage headline, header links, the
 * primary action and the footer's Company links.
 *
 * Why it exists: these strings come from the company profile and the design
 * briefs, so an accidental edit should fail a test.
 */
import { describe, expect, it } from "vitest";
import { footerCompanyNav, primaryAction, primaryNav, site } from "@/lib/site";

/*
 * lib/site.ts after the Dec 2026 redesigns (retro concept video, 24 Dec: new headline, Contact in
 * the header, "Start a project"): `tagline` is the official brand tagline (company
 * profile) and `headline` the homepage H1; the old `supportingTagline` key is gone, and Privacy
 * moved from the footer's Company list to its bottom bar. Contact was later taken out of the
 * header links again; the "Start a project" action still leads there.
 */
// Checks the brand text and navigation lists exported by lib/site.
describe("site facts", () => {
  // Proves the tagline and headline text and that the old key is gone.
  it("names the official tagline and the homepage headline", () => {
    expect(site.tagline).toBe("Smart Decisions. Smart Solutions.");
    expect(site.headline).toBe("We build intelligent software.");
    expect(site).not.toHaveProperty("supportingTagline");
  });

  // Proves the four header links in order and the single action to /contact.
  it("keeps the header navigation (no Contact) and the one primary action to the inquiry page", () => {
    expect(primaryNav.map((i) => [i.label, i.href])).toEqual([
      ["Home", "/"],
      ["About", "/about"],
      ["Services", "/services"],
      ["Work", "/work"],
    ]);
    expect(primaryAction).toEqual({ href: "/contact", label: "Start a project" });
  });

  // Proves the footer Company links and that Privacy is not among them.
  it("lists Work, About and Contact in the footer's Company column, without Privacy", () => {
    expect(footerCompanyNav.map((i) => i.label)).toEqual(["Work", "About AIDIS", "Contact"]);
    expect(footerCompanyNav.some((i) => i.href === "/privacy")).toBe(false);
  });
});
