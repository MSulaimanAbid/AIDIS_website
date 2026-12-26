/**
 * @file Unit tests for the site content records and the inquiry validator.
 *
 * What it does: checks the service and project lists in content/ and the
 * rules in lib/inquiry-schema (field limits, trimming, attribution tags).
 *
 * Why it exists: the content must match the company profile and roadmap
 * labels, and the validator is the one gate every inquiry passes through on
 * the server, so mistakes in either must fail the build.
 */
import { describe, expect, it } from "vitest";
import { projects, publishedProjects } from "@/content/projects";
import { assertUniqueSlugs } from "@/content/schema";
import { services } from "@/content/services";
import { sanitizeAttribution, validateInquiry } from "@/lib/inquiry-schema";

// Checks content/services and content/projects.
describe("content records", () => {
  // Proves the service list matches the company profile, in the same order.
  it("has exactly the five profile services, in profile order", () => {
    expect(services.map((s) => s.title)).toEqual([
      "AI Development",
      "Custom Software Development",
      "Web Development",
      "Data Analytics",
      "Automation",
    ]);
  });

  // Proves the roadmap status labels and that name-only projects are marked "named" (no details).
  it("labels SENTINEL and AIOps as the roadmap requires and publishes no details for named-only projects", () => {
    const bySlug = Object.fromEntries(projects.map((p) => [p.slug, p]));
    expect(bySlug.sentinel.status).toBe("exploratory");
    expect(bySlug["aiops-monitoring"].status).toBe("research");
    for (const slug of ["sentinel", "aiops-monitoring", "job-skill-gap-analyzer"]) {
      expect(bySlug[slug].kind).toBe("named");
    }
  });

  // Proves prototypes only show made-up demo data, never client evidence.
  it("only publishes fictional-demo evidence for prototypes", () => {
    for (const p of publishedProjects) {
      if (p.status === "prototype") expect(p.evidencePermission).toBe("fictional-demo");
    }
  });

  // Proves service-to-project links point both ways, so no link leads to a missing page.
  it("links each service only to a published project that points back to it", () => {
    for (const s of services) {
      if (!s.relatedProject) continue;
      const project = publishedProjects.find((p) => p.slug === s.relatedProject);
      expect(project, s.slug).toBeDefined();
      expect(project?.relatedService, s.slug).toBe(s.slug);
    }
  });

  // Proves duplicate slugs are caught, since two pages cannot share one URL.
  it("rejects duplicate slugs", () => {
    expect(() => assertUniqueSlugs([{ slug: "a" }, { slug: "a" }], "x")).toThrow(/Duplicate/);
  });
});

// Checks validateInquiry and sanitizeAttribution from lib/inquiry-schema.
describe("inquiry validation (roadmap §9.2)", () => {
  // A valid inquiry; the extra spaces around the name test trimming.
  const valid = {
    name: "  Ayesha Khan  ",
    email: "ayesha@example.com",
    company: "",
    service: "automation",
    message: "We reconcile courier payments by hand every week.",
  };

  // Proves trimming, that an empty company is dropped and that non-English letters are allowed.
  it("trims, omits an empty company and accepts international names", () => {
    const r = validateInquiry({ ...valid, name: "Zoë Ñúñez-Øberg" });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.data.company).toBeUndefined();
      expect(r.data.name).toBe("Zoë Ñúñez-Øberg");
    }
    const t = validateInquiry(valid);
    expect(t.ok && t.data.name).toBe("Ayesha Khan");
  });

  // Proves every field rule reports its own error, plus the message limit and the "unsure" service.
  it("enforces lengths, email format and the service list", () => {
    const r = validateInquiry({
      name: "",
      email: "not-an-email",
      company: "x".repeat(121),
      service: "data",
      message: "too short",
    });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(Object.keys(r.fieldErrors).sort()).toEqual([
        "company",
        "email",
        "message",
        "name",
        "service",
      ]);
    }
    expect(validateInquiry({ ...valid, message: "x".repeat(2001) }).ok).toBe(false);
    expect(validateInquiry({ ...valid, service: "unsure" }).ok).toBe(true);
  });

  // Proves invalid UTM tags (spaces, too long, markup) are dropped and only clean ones kept.
  it("keeps valid attribution tags and discards invalid ones", () => {
    expect(
      sanitizeAttribution({
        source: "linkedin",
        medium: "has space",
        campaign: "q1_launch",
        content: "x".repeat(65),
      }),
    ).toEqual({ source: "linkedin", campaign: "q1_launch" });
    expect(sanitizeAttribution({ medium: "<script>" })).toBeUndefined();
    expect(sanitizeAttribution("nope")).toBeUndefined();
  });
});
