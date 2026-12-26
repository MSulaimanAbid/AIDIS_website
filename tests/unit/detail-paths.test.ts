/**
 * @file Unit tests for lib/detail-paths.ts, the check behind real 404s on unknown detail pages.
 *
 * Why: proxy.ts relies on it to return a genuine 404 status, so known pages must pass and
 * unknown or malformed ones must not.
 */
import { describe, expect, it } from "vitest";
import { publishedProjects } from "@/content/projects";
import { services } from "@/content/services";
import { isUnknownDetailPath } from "@/lib/detail-paths";

describe("isUnknownDetailPath", () => {
  // Proves every real service and project page is left alone (never turned into a 404).
  it("accepts every published service and project slug", () => {
    for (const s of services)
      expect(isUnknownDetailPath(`/services/${s.slug}`), s.slug).toBe(false);
    for (const p of publishedProjects)
      expect(isUnknownDetailPath(`/work/${p.slug}`), p.slug).toBe(false);
    expect(isUnknownDetailPath(`/services/${services[0].slug}/`)).toBe(false);
  });

  // Proves unknown and malformed slugs are caught, so they get a real 404 status.
  it("flags unknown and malformed slugs", () => {
    expect(isUnknownDetailPath("/services/nope")).toBe(true);
    expect(isUnknownDetailPath("/work/nope")).toBe(true);
    expect(isUnknownDetailPath("/work/%E0")).toBe(true);
  });

  // Proves other paths (listings, deeper paths, other sections) are not this check's business.
  it("ignores every other path", () => {
    for (const path of ["/services", "/work", "/", "/about", "/services/ai/extra", "/admin"]) {
      expect(isUnknownDetailPath(path), path).toBe(false);
    }
  });
});
