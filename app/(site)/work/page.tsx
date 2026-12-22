import type { Metadata } from "next";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { pageMetadata } from "@/lib/metadata";
import { CtaPanel } from "@/components/blocks/CtaPanel";
import { VisualFrame } from "@/components/blocks/VisualFrame";
import { PageHeader } from "@/components/sections/PageHeader";
import { Section, SectionHeading } from "@/components/ui/Section";
import { ButtonLink } from "@/components/ui/Button";
import { StatusLabel, type StatusTone } from "@/components/ui/StatusLabel";
import { projectVisuals } from "@/components/visuals/ProjectVisuals";
import { projectHref, projects, projectStatusLabel, publishedProjects } from "@/content/projects";
import type { ProjectStatus } from "@/content/schema";
import { getService } from "@/content/services";
import { PageTransition } from "@/components/motion/PageTransition";

export const metadata: Metadata = pageMetadata({
  title: "Work",
  description:
    "Interactive sample workflows and research projects from AIDIS, each with a clear status label.",
  path: "/work",
});

const statusTone: Record<ProjectStatus, StatusTone> = {
  prototype: "brand",
  exploratory: "neutral",
  research: "neutral",
  pending: "neutral",
};

/**
 * The three interactive prototypes as large editorial rows: a big preview beside the category,
 * status, name, summary and action, alternating sides from 1024px.
 */
function PrototypeRows() {
  return (
    <ul className="flex flex-col gap-20 md:gap-28">
      {publishedProjects.map((p, i) => {
        const Visual = projectVisuals[p.slug];
        return (
          <li
            key={p.slug}
            className="grid grid-cols-[minmax(0,1fr)] items-center gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16"
          >
            <Link
              href={projectHref(p.slug)}
              tabIndex={-1}
              aria-hidden="true"
              data-reveal="media"
              data-parallax="media"
              data-parallax-depth="12"
              className={cn("group block", i % 2 === 1 && "lg:order-2")}
            >
              <VisualFrame
                label="Illustration · fictional data"
                bleed
                className="transition-[translate,box-shadow] duration-300 ease-(--ease-out-soft) group-hover:-translate-y-1"
              >
                <div className="aspect-[16/10] overflow-hidden">
                  <div className="h-full transition-transform duration-500 ease-(--ease-out-soft) group-hover:scale-[1.02]">
                    {Visual && <Visual />}
                  </div>
                </div>
              </VisualFrame>
            </Link>
            {/* The text slides in from its own side of the row. */}
            <div
              data-reveal={i % 2 === 1 ? "slide-left" : "slide-right"}
              className="flex flex-col items-start gap-5"
            >
              {/* Phones: service and status on two lines, without the dot between them. */}
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm leading-5 font-semibold max-sm:flex-col max-sm:items-start">
                <span className="tracking-[0.06em] text-on-night-muted uppercase">
                  {getService(p.relatedService)?.title ?? "Prototype"}
                </span>
                <span
                  aria-hidden="true"
                  className="size-1 rounded-full bg-lavender/60 max-sm:hidden"
                />
                <span className="text-lavender">{projectStatusLabel[p.status]}</span>
              </p>
              <h3 className="text-title-sm font-medium text-white md:text-title">{p.title}</h3>
              <p className="measure text-body text-muted md:text-lead">{p.summary}</p>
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
      {/* The three prototype previews are shown in full in the rows below the first screen. */}
      <PageHeader
        centered
        title="Sample workflows and research"
        intro="Interactive prototypes built with fictional data. Every project shows its status."
      >
        <div className="flex w-full flex-col gap-3 pt-2 sm:w-auto sm:flex-row sm:gap-4">
          <ButtonLink href="#prototypes" variant="primary" size="lg">
            See the prototypes
          </ButtonLink>
          <ButtonLink href="/contact" variant="secondary" size="lg">
            Discuss a project
          </ButtonLink>
        </div>
      </PageHeader>

      <Section id="prototypes" labelledBy="prototypes-title" className="scroll-mt-16">
        <SectionHeading
          id="prototypes-title"
          eyebrow="Prototypes"
          title="Try them in your browser"
          intro="No client data, results or metrics are shown."
        />
        <div className="mt-14 md:mt-20">
          <PrototypeRows />
        </div>
      </Section>

      <Section labelledBy="research-title">
        <SectionHeading
          id="research-title"
          eyebrow="Research and upcoming"
          title="Projects in progress"
          intro="Details will be published once they are approved."
        />
        <ul data-reveal="stagger" className="mt-12 grid gap-5 md:mt-14 md:grid-cols-3 md:gap-6">
          {named.map((p) => (
            <li
              key={p.slug}
              className="flex flex-col gap-4 rounded-card border border-line bg-surface p-5 sm:p-6 md:p-8"
            >
              <StatusLabel tone={statusTone[p.status]} className="self-start">
                {projectStatusLabel[p.status]}
              </StatusLabel>
              <h3 className="text-subtitle font-medium text-white">{p.title}</h3>
            </li>
          ))}
        </ul>
      </Section>

      <CtaPanel
        id="work-cta-title"
        title="Have a workflow like these?"
        text={<p>Send a brief description and one example of the result you need.</p>}
        action={{ href: "/contact", label: "Discuss a project" }}
      />
    </PageTransition>
  );
}
