import { describe, expect, it } from "vitest";
import { projects, publishedProjects } from "@/content/projects";
import { assertUniqueSlugs } from "@/content/schema";
import { services } from "@/content/services";
import { sanitizeAttribution, validateInquiry } from "@/lib/inquiry-schema";

describe("content records", () => {
  it("has exactly the five profile services, in profile order", () => {
    expect(services.map((s) => s.title)).toEqual([
      "AI Development",
      "Custom Software Development",
      "Web Development",
      "Data Analytics",
      "Automation",
    ]);
  });

  it("labels SENTINEL and AIOps as the roadmap requires and publishes no details for named-only projects", () => {
    const bySlug = Object.fromEntries(projects.map((p) => [p.slug, p]));
    expect(bySlug.sentinel.status).toBe("exploratory");
    expect(bySlug["aiops-monitoring"].status).toBe("research");
    for (const slug of ["sentinel", "aiops-monitoring", "job-skill-gap-analyzer"]) {
      expect(bySlug[slug].kind).toBe("named");
    }
  });

  it("only publishes fictional-demo evidence for prototypes", () => {
    for (const p of publishedProjects) {
      if (p.status === "prototype") expect(p.evidencePermission).toBe("fictional-demo");
    }
  });

  it("links each service only to a published project that points back to it", () => {
    for (const s of services) {
      if (!s.relatedProject) continue;
      const project = publishedProjects.find((p) => p.slug === s.relatedProject);
      expect(project, s.slug).toBeDefined();
      expect(project?.relatedService, s.slug).toBe(s.slug);
    }
  });

  it("rejects duplicate slugs", () => {
    expect(() => assertUniqueSlugs([{ slug: "a" }, { slug: "a" }], "x")).toThrow(/Duplicate/);
  });
});

describe("inquiry validation (roadmap §9.2)", () => {
  const valid = {
    name: "  Ayesha Khan  ",
    email: "ayesha@example.com",
    company: "",
    service: "automation",
    message: "We reconcile courier payments by hand every week.",
  };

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
