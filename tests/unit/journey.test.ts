import { describe, expect, it } from "vitest";
import {
  describeRouteTransition,
  isSamePageHref,
  journeyPageFor,
  routeTransitionTypes,
} from "@/lib/journey";

describe("site journey", () => {
  it("tells same-page scrolls from route changes", () => {
    expect(isSamePageHref("#catalog")).toBe(true);
    expect(isSamePageHref("/work")).toBe(false);
  });

  it("finds the journey page of a path, including nested routes", () => {
    expect(journeyPageFor("/")?.title).toBe("Home");
    expect(journeyPageFor("/services/automation")?.title).toBe("Services");
    expect(journeyPageFor("/contact?service=web")?.title).toBe("Project inquiry");
    expect(journeyPageFor("/privacy")).toBeUndefined();
    expect(journeyPageFor(null)).toBeUndefined();
  });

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

  it("ignores navigations that are not tagged route changes", () => {
    expect(describeRouteTransition([])).toBeNull();
    expect(describeRouteTransition(["nav-forward"])).toBeNull();
  });

  it("still tags a route change from a page outside the journey", () => {
    expect(describeRouteTransition(routeTransitionTypes("/privacy", "/work"))).toEqual({
      from: undefined,
      to: "Work",
      href: "/work",
    });
  });
});
