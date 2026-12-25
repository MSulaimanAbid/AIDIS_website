import type { Metadata } from "next";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { pageMetadata } from "@/lib/metadata";
import { CtaPanel } from "@/components/blocks/CtaPanel";
import { ProjectLibrary } from "@/components/sections/ProjectLibrary";
import { ProjectIcon, projectIcons } from "@/components/sections/ProjectWindow";
import { StatusLabel } from "@/components/ui/StatusLabel";
import { CardBar } from "@/components/ui/Window";
import { HeaderActions, PageHeader } from "@/components/sections/PageHeader";
import { Section, SectionHeading } from "@/components/ui/Section";
import { ButtonLink, TextLink } from "@/components/ui/Button";
import { stretchedLinkClasses } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { projectHref, projects, projectStatusLabel, publishedProjects } from "@/content/projects";
import { getService } from "@/content/services";
import { PageTransition } from "@/components/motion/PageTransition";

export const metadata: Metadata = pageMetadata({
  title: "Work",
  description:
    "Interactive sample workflows and research projects from AIDIS, each with a clear status label.",
  path: "/work",
});

/**
 * First-screen index of the three prototypes: pixel number, name, related service and status, on
 * hairlines. Each row opens the prototype's own page.
 */
function PrototypeIndex() {
  return (
    <ol aria-label="Prototypes on this page" className="hero-fit-12 border-b border-line">
      {publishedProjects.map((p, i) => (
        <li key={p.slug} className="group relative border-t border-line">
          <div className="grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-x-4 py-3 lg:items-start lg:py-5">
            <span
              aria-hidden="true"
              className="inline-flex size-9 items-center justify-center border-2 border-outline bg-lavender-fill pixel text-pixel text-lavender-ink shadow-px-sm"
            >
              {String(i + 1).padStart(2, "0")}
            </span>
            <div className="flex min-w-0 flex-col gap-1">
              <Link
                href={projectHref(p.slug)}
                className={cn(
                  stretchedLinkClasses,
                  "font-display text-h3 font-medium text-ink transition-colors duration-150 group-hover:text-lavender",
                )}
              >
                {p.title}
              </Link>
              {/* Names only below 1024px, where the index shares the first screen with the text. */}
              <p className="text-small text-muted max-lg:hidden">
                {getService(p.relatedService)?.title}
              </p>
              <p className="font-mono text-meta text-faint max-lg:hidden">
                {projectStatusLabel[p.status]}
              </p>
            </div>
            <Icon
              name="arrow-right"
              className="size-4.5 text-muted transition-colors duration-150 group-hover:text-lavender lg:mt-1"
            />
          </div>
        </li>
      ))}
    </ol>
  );
}

/**
 * The three projects listed without approved details: small cream library cards with their icon,
 * name and status, and a plain note instead of invented screens.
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

export default function WorkPage() {
  return (
    <PageTransition>
      <PageHeader
        fullScreen
        titleSize="hero"
        eyebrow="Work"
        title="Sample workflows and research"
        intro={
          <p>Interactive prototypes built with fictional data. Every project shows its status.</p>
        }
        // Below 1024px the index shrinks to names only and shows where the screen has room.
        visual={<PrototypeIndex />}
      >
        <HeaderActions>
          <ButtonLink href="#library" variant="primary" size="lg">
            Open the library
          </ButtonLink>
          <TextLink href="/contact" standalone>
            Discuss a project
          </TextLink>
        </HeaderActions>
      </PageHeader>

      <Section
        id="library"
        tone="night"
        labelledBy="library-title"
        className="scroll-mt-24"
        reveal={false}
      >
        <div data-reveal="">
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
