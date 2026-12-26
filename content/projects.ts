/**
 * @file The project library shown on the Work pages and homepage.
 *
 * What it does: lists every project record, validates them with the content
 * schema when the module loads, and exports filtered lists, a lookup, a URL
 * helper and the status labels visitors see.
 *
 * Why it exists: one checked source of project content; a bad record (unknown
 * service, repeated slug, missing field) fails the build instead of reaching
 * the site.
 */
import { z } from "@/lib/zod";
import { assertUniqueSlugs, projectSchema, type Project, type ProjectStatus } from "./schema";
import { isServiceSlug } from "./services";

/*
 * Project library.
 * - BookFlow, Retail analytics and ScentHunt: the three sample workflows in the AIDIS Company
 *   Profile. Their write-ups describe the fictional prototypes only — no client, metric or result.
 * - Job Skill Gap Analyzer, SENTINEL and AIOps Monitoring & Incident Intelligence are named in the
 *   implementation roadmap without approved details, so they are listed by name and status only.
 */
// Raw records; `kind: "named"` entries carry only slug, title and status.
const records: Array<z.input<typeof projectSchema>> = [
  {
    kind: "published",
    slug: "scenthunt",
    title: "ScentHunt",
    status: "prototype",
    featured: true,
    summary:
      "Choose a scent family, occasion and price limit. The demo uses explicit rules to rank eight blends and explain the top match.",
    problem:
      "Shoppers buying fragrance online cannot try it first, so they need help narrowing many options down to a few that suit them.",
    approach:
      "Readable rules score every blend on scent family and occasion, and leave out blends above the price limit. The top match comes with a plain-language explanation of why it ranked first.",
    evidence: "The interactive prototype below, using eight fictional blends.",
    evidencePermission: "fictional-demo",
    limitations:
      "The blends and rules are fictional and fixed. The prototype does not learn from shopper behaviour and is not connected to a real catalogue or store.",
    nextStep:
      "Apply the same approach to a real catalogue and review the recommendations with the people who use them.",
    relatedService: "ai",
    demo: "scenthunt",
    ctaLabel: "Discuss a recommendation project",
    ctaHref: "/contact?service=ai",
  },
  {
    kind: "published",
    slug: "bookflow",
    title: "BookFlow",
    status: "prototype",
    featured: true,
    summary:
      "Submit the same order twice to see how a duplicate is blocked. Try a missing cover to pause an order before simulated printing.",
    problem:
      "Print-on-demand orders sometimes arrive twice or without the files needed to print, which wastes time and materials if nobody catches them first.",
    approach:
      "Every order is checked before simulated printing. A repeated order reference is blocked as a duplicate, and an order without a cover file is paused until the file is added.",
    evidence: "The interactive prototype below, using fictional orders.",
    evidencePermission: "fictional-demo",
    limitations:
      "Printing is simulated and the orders are fictional. The prototype is not connected to a store, a printer or a payment system.",
    nextStep:
      "Map the checks your team makes today and test them on a sample of your own order exports.",
    relatedService: "software",
    demo: "bookflow",
    ctaLabel: "Discuss an order workflow",
    ctaHref: "/contact?service=software",
  },
  {
    kind: "published",
    slug: "retail-analytics",
    title: "Retail analytics",
    status: "prototype",
    featured: true,
    summary:
      "Filter 72 orders by city and channel. Compare delivered sales with returns, then download the selected orders as a CSV file.",
    problem:
      "Online retailers need to see where sales hold up and where returns cut into them, by city and by sales channel, without waiting for a manual report.",
    approach:
      "City and channel filters update delivered sales, returns and the return rate together, and the orders behind the figures can be downloaded as a CSV file.",
    evidence: "The interactive prototype below, using 72 fictional orders.",
    evidencePermission: "fictional-demo",
    limitations:
      "The 72 orders are fictional and fixed. Returns are recorded per order, and there is no live data connection.",
    nextStep:
      "Agree the weekly questions your managers ask and test a dashboard on a sample of your own sales export.",
    relatedService: "analytics",
    demo: "retail-analytics",
    ctaLabel: "Discuss a reporting dashboard",
    ctaHref: "/contact?service=analytics",
  },
  {
    kind: "named",
    slug: "job-skill-gap-analyzer",
    title: "Job Skill Gap Analyzer",
    status: "pending",
  },
  { kind: "named", slug: "sentinel", title: "SENTINEL", status: "exploratory" },
  {
    kind: "named",
    slug: "aiops-monitoring",
    title: "AIOps Monitoring & Incident Intelligence",
    status: "research",
  },
];

// Validate (and fill defaults for) every record at load time.
export const projects: readonly Project[] = records.map((r) => projectSchema.parse(r));
assertUniqueSlugs(projects, "project");
// Each published project must point at a service that really exists.
for (const p of projects) {
  if (p.kind === "published" && !isServiceSlug(p.relatedService)) {
    throw new Error(`Project ${p.slug} references unknown service ${p.relatedService}`);
  }
}

/** Projects with a full write-up (and a detail page). */
export const publishedProjects = projects.filter((p) => p.kind === "published");
/** Published projects marked for the homepage preview. */
export const featuredProjects = publishedProjects.filter((p) => p.featured);

/**
 * Finds a published project by slug.
 *
 * Input: `slug`, e.g. "bookflow".
 * Output: the project, or undefined if there is no published project with that slug.
 *
 * Why: the /work/[slug] page uses it to render a project or show "not found".
 */
export function getPublishedProject(slug: string) {
  return publishedProjects.find((p) => p.slug === slug);
}

/**
 * Builds a project's page URL.
 *
 * Input: `slug`. Output: e.g. "/work/bookflow".
 * Why: keeps the route shape in one place.
 */
export const projectHref = (slug: string) => `/work/${slug}`;

/** Status wording shown to visitors (roadmap §8.3 labels for SENTINEL and AIOps). */
export const projectStatusLabel: Record<ProjectStatus, string> = {
  prototype: "Interactive prototype · fictional data",
  exploratory: "Exploratory event analysis",
  research: "Ongoing research",
  pending: "Details to be published",
};
