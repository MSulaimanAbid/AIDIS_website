/**
 * @file One project page ("/work/[slug]").
 *
 * What it does: looks up the published project from the URL, builds its metadata, and renders
 * the first screen, the live prototype (if there is one), how it works and a closing panel.
 *
 * Why it exists: each published project needs its own page; one template fills them all from
 * content/projects.
 */
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { CtaPanel } from "@/components/blocks/CtaPanel";
import { BookFlowDemo } from "@/components/demos/BookFlowDemo";
import { RetailAnalyticsDemo } from "@/components/demos/RetailAnalyticsDemo";
import { ScentHuntDemo } from "@/components/demos/ScentHuntDemo";
import { HeaderActions, PageHeader } from "@/components/sections/PageHeader";
import { ButtonLink, TextLink } from "@/components/ui/Button";
import { Section, SectionHeading } from "@/components/ui/Section";
import { Window } from "@/components/ui/Window";
import { VisualFrame } from "@/components/blocks/VisualFrame";
import { projectVisuals } from "@/components/visuals/ProjectVisuals";
import { getPublishedProject, projectStatusLabel, publishedProjects } from "@/content/projects";
import type { PublishedProject } from "@/content/schema";
import { getService } from "@/content/services";
import { primaryAction } from "@/lib/site";
import { PageTransition } from "@/components/motion/PageTransition";

/*
 * Every slug is prerendered from generateStaticParams, so navigations here never wait in
 * production. Opting out of instant-navigation validation keeps notFound() outside a Suspense
 * boundary, which preserves the 404 status for unknown slugs.
 */
export const instant = false;

/**
 * Lists every published project slug for prerendering.
 *
 * Input: none.
 * Output: an array of `{ slug }` objects, one per published project.
 *
 * Why: Next.js builds a static page for each slug at build time, so these pages load instantly.
 */
export function generateStaticParams() {
  return publishedProjects.map((p) => ({ slug: p.slug }));
}

/**
 * Builds the page metadata for one project.
 *
 * Input: `params`, a Promise holding the route's `slug`.
 * Output: a Promise of the Metadata (title, description, canonical path), or `{}` for an
 * unknown slug.
 *
 * Why: each project page needs its own title and description in search results and share
 * cards; an unknown slug gets nothing because the page itself returns a 404.
 */
export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const project = getPublishedProject((await params).slug);
  if (!project) return {};
  return pageMetadata({
    title: project.title,
    description: project.summary,
    path: `/work/${project.slug}`,
  });
}

/**
 * The live prototype for each demo id, as a function that renders it.
 * Typing it as a Record over every demo id makes TypeScript flag a demo with no component.
 */
const demos: Record<NonNullable<PublishedProject["demo"]>, () => ReactNode> = {
  bookflow: () => <BookFlowDemo />,
  "retail-analytics": () => <RetailAnalyticsDemo />,
  scenthunt: () => <ScentHuntDemo />,
};

/**
 * Renders one project page.
 *
 * Input: `params`, a Promise holding the route's `slug`.
 * Output: a Promise of the project page inside a PageTransition; an unknown slug shows the 404
 * page instead.
 *
 * Why: one template for every published project. Project page (retro redesign): the first
 * screen with the interface preview, then the live demo (up to 1024px wide), then how it works
 * (problem and solution windows, limitations, what it is built with, the related service), then
 * the closing panel.
 */
export default async function ProjectPage({ params }: PageProps<"/work/[slug]">) {
  const project = getPublishedProject((await params).slug);
  if (!project) notFound();
  const service = getService(project.relatedService);
  const Visual = projectVisuals[project.slug];

  /*
   * The "what you can see" note (it points at the demo "below") and the next step (the closing
   * panel says it) are left out here: the demo now sits directly above these facts.
   */
  const facts: Array<{ term: string; detail: ReactNode }> = [
    { term: "Limitations", detail: project.limitations },
    {
      // True of every prototype on this site: written for it and run in the visitor's browser.
      term: "Built with",
      detail: "TypeScript and React. The prototype runs in your browser on fictional sample data.",
    },
    // Add the related service row only when the project names a known service.
    ...(service
      ? [
          {
            term: "Related service",
            detail: <TextLink href={`/services/${service.slug}`}>{service.title}</TextLink>,
          },
        ]
      : []),
  ];

  return (
    <PageTransition>
      <PageHeader
        breadcrumb={[{ label: "Work", href: "/work" }, { label: project.title }]}
        eyebrow={projectStatusLabel[project.status]}
        title={project.title}
        intro={<p>{project.summary}</p>}
        visual={
          Visual && (
            <VisualFrame label="Interface preview · fictional data" bleed>
              <div className="h-64 sm:h-72">
                <Visual />
              </div>
            </VisualFrame>
          )
        }
      >
        <HeaderActions>
          {project.demo && (
            <ButtonLink href="#demo" variant="primary" size="lg">
              Try the prototype
            </ButtonLink>
          )}
          <TextLink href={project.ctaHref} standalone>
            {project.ctaLabel}
          </TextLink>
        </HeaderActions>
      </PageHeader>

      {project.demo && (
        <Section id="demo" className="scroll-mt-24" reveal={false}>
          <div className="max-w-[64rem]">{demos[project.demo]()}</div>
        </Section>
      )}

      <Section tone="deep" labelledBy="about-project-title">
        <SectionHeading
          id="about-project-title"
          eyebrow="About this prototype"
          title="How it works"
        />
        <div className="mt-8 grid gap-6 md:mt-10 md:grid-cols-2 lg:mt-12">
          <Window label="Problem.txt" bodyClassName="p-5 sm:p-6">
            <h3 className="text-h3 text-ink">The problem</h3>
            <p className="mt-2 text-muted">{project.problem}</p>
          </Window>
          <Window label="Solution.txt" bodyClassName="p-5 sm:p-6">
            <h3 className="text-h3 text-ink">Solution and functionality</h3>
            <p className="mt-2 text-muted">{project.approach}</p>
          </Window>
        </div>
        <dl className="mt-10 border-b border-line">
          {facts.map((f) => (
            <div
              key={f.term}
              className="grid gap-2 border-t border-line py-6 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-8"
            >
              <dt className="pixel text-pixel text-lavender sm:pt-1">{f.term}</dt>
              <dd className="text-muted">{f.detail}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <CtaPanel
        id="project-cta-title"
        variant="panel"
        title="Want to test this on your own data?"
        text={<p>{project.nextStep}</p>}
        // The specific label is the hero's link; the short one keeps the button on one line at 320px.
        action={{ href: project.ctaHref, label: primaryAction.label }}
      />
    </PageTransition>
  );
}
