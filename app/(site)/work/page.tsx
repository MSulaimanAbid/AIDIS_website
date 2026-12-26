/**
 * @file The Work overview page ("/work").
 *
 * What it does: shows the pixel hero, the project library of published prototypes, cards for
 * the projects still in progress and a closing call to action.
 *
 * Why it exists: it is where visitors browse AIDIS's sample workflows and research projects,
 * each with a clear status label.
 */
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { CtaPanel } from "@/components/blocks/CtaPanel";
import { ProjectLibrary } from "@/components/sections/ProjectLibrary";
import { ProjectIcon, projectIcons } from "@/components/sections/ProjectWindow";
import { StatusLabel } from "@/components/ui/StatusLabel";
import { CardBar } from "@/components/ui/Window";
import { PixelHero } from "@/components/sections/PixelHero";
import { WorkArt } from "@/components/visuals/pixel/PixelArt";
import { Section, SectionHeading } from "@/components/ui/Section";
import { projects, projectStatusLabel } from "@/content/projects";
import { PageTransition } from "@/components/motion/PageTransition";

/** Page title, description and canonical path for search engines and share cards. */
export const metadata: Metadata = pageMetadata({
  title: "Work",
  description:
    "Interactive sample workflows and research projects from AIDIS, each with a clear status label.",
  path: "/work",
});

/**
 * Cards for the projects that are named but not yet published. The "Details to be published"
 * note is skipped when the status label already says the same thing.
 *
 * Input: none (reads `projects`).
 * Output: a list of small cards, one per "named" project.
 *
 * Why: the three projects listed without approved details: small cream library cards with their
 * icon, name and status, and a plain note instead of invented screens.
 */
function InProgressCards() {
  const named = projects.filter((p) => p.kind === "named");
  return (
    <ul data-reveal="stagger" className="grid gap-6 md:grid-cols-3">
      {named.map((p) => (
        <li key={p.slug}>
          <article className="window flex h-full flex-col on-cream">
            <CardBar />
            <div className="flex flex-1 flex-col items-start gap-3 p-5">
              <ProjectIcon name={projectIcons[p.slug] ?? "layers"} className="size-10" />
              <h3 className="text-h3 text-ink">{p.title}</h3>
              <StatusLabel tone="neutral">{projectStatusLabel[p.status]}</StatusLabel>
              {projectStatusLabel[p.status] !== "Details to be published" && (
                <p className="mt-auto pt-2 pixel text-pixel text-muted">Details to be published</p>
              )}
            </div>
          </article>
        </li>
      ))}
    </ul>
  );
}

/** Typed one at a time in the first screen (Dec 2026 hero brief). */
const workSentences = [
  "Explore software built around real problems.",
  "See ideas become interactive solutions.",
  "Every project starts with a better workflow.",
  "We turn concepts into useful products.",
] as const;

/**
 * Renders the Work overview page.
 *
 * Input: none.
 * Output: the hero, project library, in-progress cards and closing panel inside a
 * PageTransition.
 *
 * Why: Next.js renders this default export for "/work".
 */
export default function WorkPage() {
  return (
    <PageTransition>
      <PixelHero
        page="/work"
        labelledBy="page-title"
        tone="deep"
        eyebrow="Work"
        sentences={workSentences}
        footnote="Interactive prototypes · Fictional data"
        primary={{ href: "#library", label: "Open the library" }}
        secondary={{ href: "/contact", label: "Discuss a project" }}
        art={<WorkArt />}
      />

      <Section
        id="library"
        tone="night"
        labelledBy="library-title"
        className="section-anchor"
        reveal={false}
      >
        <div
          // The scroll reveal is applied to the heading only, not to the library below.
          data-reveal=""
        >
          <SectionHeading
            id="library-title"
            eyebrow="Project library"
            title="Browse our software"
            intro="Choose a project to open its window. The prototypes run on fictional data; no client data, results or metrics are shown."
          />
        </div>
        <ProjectLibrary className="mt-8 md:mt-10 lg:mt-12" />
      </Section>

      <Section id="in-progress" labelledBy="research-title" className="scroll-mt-24">
        <SectionHeading
          id="research-title"
          eyebrow="Research and upcoming"
          title="Projects in progress"
          intro="Details will be published once they are approved."
        />
        <div className="mt-8 md:mt-10 lg:mt-12">
          <InProgressCards />
        </div>
      </Section>

      <CtaPanel
        id="work-cta-title"
        variant="panel"
        title="Have a workflow like these?"
        text={<p>Send a brief description and one example of the result you need.</p>}
        action={{ href: "/contact", label: "Discuss a project" }}
      />
    </PageTransition>
  );
}
