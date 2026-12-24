import type { Metadata } from "next";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { pageMetadata } from "@/lib/metadata";
import { CtaPanel } from "@/components/blocks/CtaPanel";
import { VisualFrame } from "@/components/blocks/VisualFrame";
import { HeaderActions, PageHeader } from "@/components/sections/PageHeader";
import { Section, SectionHeading } from "@/components/ui/Section";
import { ButtonLink, TextLink } from "@/components/ui/Button";
import { stretchedLinkClasses } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { projectVisuals } from "@/components/visuals/ProjectVisuals";
import { projectHref, projects, projectStatusLabel, publishedProjects } from "@/content/projects";
import { getService } from "@/content/services";
import { PageTransition } from "@/components/motion/PageTransition";

export const metadata: Metadata = pageMetadata({
  title: "Work",
  description:
    "Interactive sample workflows and research projects from AIDIS, each with a clear status label.",
  path: "/work",
});

/** Anchor of a prototype's row on this page (the header index links to it). */
const rowId = (slug: string) => `prototype-${slug}`;

/**
 * First-screen index of the three prototypes: number, name, related service and status in DM
 * Mono, on hairlines. Each row jumps to its full row further down the page.
 */
function PrototypeIndex() {
  return (
    <ol aria-label="Prototypes on this page" className="border-b border-line">
      {publishedProjects.map((p, i) => (
        <li key={p.slug} className="group relative border-t border-line">
          <div className="grid grid-cols-[2.5rem_minmax(0,1fr)_auto] gap-x-4 py-5">
            <span aria-hidden="true" className="pt-1 font-mono text-meta text-faint">
              {String(i + 1).padStart(2, "0")}
            </span>
            <div className="flex min-w-0 flex-col gap-1">
              <Link
                href={`#${rowId(p.slug)}`}
                className={cn(
                  stretchedLinkClasses,
                  "font-display text-h3 font-medium text-ink transition-colors duration-150 group-hover:text-lavender",
                )}
              >
                {p.title}
              </Link>
              <p className="text-small text-muted">{getService(p.relatedService)?.title}</p>
              <p className="font-mono text-meta text-faint">{projectStatusLabel[p.status]}</p>
            </div>
            <Icon
              name="arrow-right"
              className="mt-1 size-4.5 rotate-90 text-muted transition-colors duration-150 group-hover:text-lavender"
            />
          </div>
        </li>
      ))}
    </ol>
  );
}

/**
 * The three interactive prototypes as editorial rows: a flat preview beside the category,
 * status, name, summary and action, alternating sides from 1024px. The preview moves with a light
 * parallax; the text rises into place.
 */
function PrototypeRows() {
  return (
    <ul className="flex flex-col gap-16 md:gap-24">
      {publishedProjects.map((p, i) => {
        const Visual = projectVisuals[p.slug];
        return (
          <li
            key={p.slug}
            id={rowId(p.slug)}
            className={cn(
              "grid scroll-mt-24 grid-cols-[minmax(0,1fr)] items-center gap-8 lg:gap-16",
              // The preview always takes the wider 7/12, on alternating sides.
              i % 2 === 1
                ? "lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
                : "lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]",
            )}
          >
            <Link
              href={projectHref(p.slug)}
              tabIndex={-1}
              aria-hidden="true"
              data-parallax="media"
              data-parallax-depth="12"
              className={cn("block", i % 2 === 1 && "lg:order-2")}
            >
              <VisualFrame
                label="Illustration · fictional data"
                bleed
                frameClassName="card-interactive"
              >
                <div className="h-64 sm:h-72">{Visual && <Visual />}</div>
              </VisualFrame>
            </Link>
            <div data-reveal="" className="flex flex-col items-start gap-4">
              <p className="flex flex-col gap-1">
                <span className="text-small text-muted">
                  {getService(p.relatedService)?.title ?? "Prototype"}
                </span>
                <span className="font-mono text-meta text-faint">
                  {projectStatusLabel[p.status]}
                </span>
              </p>
              <h3 className="text-xl leading-7 text-ink lg:text-2xl lg:leading-8">{p.title}</h3>
              <p className="measure text-body text-muted">{p.summary}</p>
              <ButtonLink href={projectHref(p.slug)} variant="secondary" className="mt-2" arrow>
                Open {p.title}
              </ButtonLink>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default function WorkPage() {
  const named = projects.filter((p) => p.kind === "named");
  return (
    <PageTransition>
      <PageHeader
        title="Sample workflows and research"
        intro={
          <p>Interactive prototypes built with fictional data. Every project shows its status.</p>
        }
        // Phones and tablets go straight from the actions to the rows the index points at.
        visual={<PrototypeIndex />}
        visualDesktopOnly
        alignTop
      >
        <HeaderActions>
          <ButtonLink href="#prototypes" variant="primary" size="lg">
            See the prototypes
          </ButtonLink>
          <TextLink href="/contact" standalone>
            Discuss a project
          </TextLink>
        </HeaderActions>
      </PageHeader>

      <Section
        id="prototypes"
        labelledBy="prototypes-title"
        className="scroll-mt-24"
        reveal={false}
      >
        <div data-reveal="">
          <SectionHeading
            id="prototypes-title"
            eyebrow="Prototypes"
            title="Try them in your browser"
            intro="No client data, results or metrics are shown."
          />
        </div>
        <div className="mt-8 md:mt-10 lg:mt-12">
          <PrototypeRows />
        </div>
      </Section>

      <Section labelledBy="research-title">
        <div className="grid gap-8 md:gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
          <SectionHeading
            id="research-title"
            eyebrow="Research and upcoming"
            title="Projects in progress"
            intro="Details will be published once they are approved."
          />
          <ul data-reveal="stagger" className="border-b border-line">
            {named.map((p) => (
              <li
                key={p.slug}
                className="flex flex-col gap-1 border-t border-line py-5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-8"
              >
                <h3 className="text-h3 text-ink">{p.title}</h3>
                <p className="shrink-0 font-mono text-meta text-muted">
                  {projectStatusLabel[p.status]}
                </p>
              </li>
            ))}
          </ul>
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
