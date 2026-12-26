/**
 * @file Unit tests for the site journey helpers (lib/journey).
 *
 * What it does: checks link classification, which journey page a path
 * belongs to, and the view-transition type tags for page changes.
 *
 * Why it exists: the page transition reads these tags to show where the
 * visitor is coming from and going to, so wrong tags would show wrong titles.
 */
import { describe, expect, it } from "vitest";
import {
  describeRouteTransition,
  isSamePageHref,
  journeyPageFor,
  routeTransitionTypes,
} from "@/lib/journey";

// Covers the Home → About → Services → Work → Contact journey.
describe("site journey", () => {
  // Proves a "#..." link is a same-page scroll and a path is a page change.
  it("tells same-page scrolls from route changes", () => {
    expect(isSamePageHref("#catalog")).toBe(true);
    expect(isSamePageHref("/work")).toBe(false);
  });

  // Proves nested paths and query strings map to their section, and other paths to nothing.
  it("finds the journey page of a path, including nested routes", () => {
    expect(journeyPageFor("/")?.title).toBe("Home");
    expect(journeyPageFor("/services/automation")?.title).toBe("Services");
    expect(journeyPageFor("/contact?service=web")?.title).toBe("Project inquiry");
    expect(journeyPageFor("/privacy")).toBeUndefined();
    expect(journeyPageFor(null)).toBeUndefined();
  });

  // Each step of the journey: from path, to path, and their expected titles.
  it.each([
    ["/", "/about", "Home", "About"],
    ["/about", "/services", "About", "Services"],
    ["/services", "/work", "Services", "Work"],
    ["/work", "/contact", "Work", "Project inquiry"],
  ])("tags %s → %s with both titles and the route", (from, to, fromTitle, toTitle) => {
    const types = routeTransitionTypes(from, to);
    // Ident-safe, so CSS can match them with :active-view-transition-type().
    for (const t of types) expect(t).toMatch(/^[a-z][a-z-]*$/);
    expect(describeRouteTransition(types)).toEqual({ from: fromTitle, to: toTitle, href: to });
  });

  // Proves untagged or unrelated transitions give null, so no route animation runs.
  it("ignores navigations that are not tagged route changes", () => {
    expect(describeRouteTransition([])).toBeNull();
    expect(describeRouteTransition(["nav-forward"])).toBeNull();
  });

  // Proves leaving a page outside the journey (e.g. /privacy) still names the destination.
  it("still tags a route change from a page outside the journey", () => {
    expect(describeRouteTransition(routeTransitionTypes("/privacy", "/work"))).toEqual({
      from: undefined,
      to: "Work",
      href: "/work",
    });
  });
});
