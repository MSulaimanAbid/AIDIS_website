import { z } from "@/lib/zod";

/*
 * Content schemas (roadmap §5.2). Records are validated when their module loads, so an invalid
 * record fails `next build` and the unit tests rather than reaching the site.
 */

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "slug must be lower-kebab-case");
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

const titledText = z.object({ title: text, text });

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

export const projectStatusSchema = z.enum(["prototype", "exploratory", "research", "pending"]);
export type ProjectStatus = z.infer<typeof projectStatusSchema>;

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

export const projectSchema = z.discriminatedUnion("kind", [publishedProject, namedProject]);
export type Project = z.infer<typeof projectSchema>;
export type PublishedProject = Extract<Project, { kind: "published" }>;

/** Throws if slugs repeat. */
export function assertUniqueSlugs(records: ReadonlyArray<{ slug: string }>, label: string) {
  const seen = new Set<string>();
  for (const r of records) {
    if (seen.has(r.slug)) throw new Error(`Duplicate ${label} slug: ${r.slug}`);
    seen.add(r.slug);
  }
}
