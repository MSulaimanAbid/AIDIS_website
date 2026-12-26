/**
 * @file Content schemas (roadmap §5.2) for services and projects.
 *
 * What it does: defines with Zod what a service record and a project record
 * must contain, plus a duplicate-slug check.
 *
 * Why it exists: records are validated when their module loads, so an invalid
 * record fails `next build` and the unit tests rather than reaching the site.
 */
import { z } from "@/lib/zod";

// URL-safe identifier, e.g. "retail-analytics".
const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "slug must be lower-kebab-case");
// Any non-empty text (after trimming).
const text = z.string().trim().min(1);
/** Internal route the CTA points at; must start with a known public route. */
const ctaHref = z
  .string()
  .regex(
    /^\/(contact|services|work|about)(\/[a-z0-9-]+)?(\?service=[a-z]+)?$/,
    "invalid CTA route",
  );

/** Icons a content record may name (a subset of components/ui/Icon). */
export const featureIcons = [
  "assistant",
  "sparkles",
  "code",
  "devices",
  "chart",
  "workflow",
  "layers",
  "file",
  "clock",
  "shield",
  "users",
  "target",
  "search",
  "message",
  "database",
  "check",
  "warning",
] as const;

// A short heading with a sentence under it.
const titledText = z.object({ title: text, text });

/** What one service record (a /services/[slug] page) must contain. */
export const serviceSchema = z.object({
  slug,
  title: text,
  /** Short form used in buttons, e.g. "an AI project". */
  shortName: text,
  openingQuestion: text.endsWith("?"),
  /** Verbatim from the company profile. */
  summary: text,
  /** One paragraph on what the service is and how AIDIS approaches it. */
  explanation: text,
  /** Everyday problems the service addresses, in the customer's words. */
  problems: z.array(titledText).min(2).max(4),
  /** What AIDIS builds or does. */
  provides: z
    .array(titledText.extend({ icon: z.enum(featureIcons) }))
    .min(2)
    .max(4),
  example: text,
  /** Published project whose prototype illustrates the service. */
  relatedProject: slug.optional(),
  inputs: z.array(text).min(1),
  output: text,
  exclusions: z.array(text).min(1),
  ctaLabel: text,
  ctaHref,
  /** Optional embedded demo key shown on the detail page. */
  demo: z.enum(["order-review"]).optional(),
});
export type Service = z.infer<typeof serviceSchema>;

/** How far along a project is; visitor wording is in content/projects.ts. */
export const projectStatusSchema = z.enum(["prototype", "exploratory", "research", "pending"]);
export type ProjectStatus = z.infer<typeof projectStatusSchema>;

// Fields every project has, whether published or only named.
const projectBase = z.object({
  slug,
  title: text,
  status: projectStatusSchema,
  featured: z.boolean().default(false),
});

/** A project with an approved write-up gets a detail page. */
const publishedProject = projectBase.extend({
  kind: z.literal("published"),
  summary: text,
  problem: text,
  approach: text,
  evidence: text,
  /** Explicit permission for what is shown (roadmap §5.2). */
  evidencePermission: z.enum(["fictional-demo", "client-approved"]),
  limitations: text,
  nextStep: text,
  relatedService: slug,
  demo: z.enum(["bookflow", "retail-analytics", "scenthunt"]).optional(),
  image: z.object({ src: text, alt: text }).optional(),
  ctaLabel: text,
  ctaHref,
});

/** Named in an approved document but with no approved details yet: listed, never expanded. */
const namedProject = projectBase.extend({
  kind: z.literal("named"),
});

/** A project is either published or named; `kind` tells them apart. */
export const projectSchema = z.discriminatedUnion("kind", [publishedProject, namedProject]);
export type Project = z.infer<typeof projectSchema>;
export type PublishedProject = Extract<Project, { kind: "published" }>;

/**
 * Throws if slugs repeat.
 *
 * Input: `records`, anything with a `slug`; `label`, a word for the error ("project", "service").
 * Output: none; throws `Duplicate <label> slug: <slug>` on the first repeat.
 *
 * Why: slugs become URLs, so two records with the same slug would collide.
 */
export function assertUniqueSlugs(records: ReadonlyArray<{ slug: string }>, label: string) {
  const seen = new Set<string>();
  for (const r of records) {
    if (seen.has(r.slug)) throw new Error(`Duplicate ${label} slug: ${r.slug}`);
    seen.add(r.slug);
  }
}
