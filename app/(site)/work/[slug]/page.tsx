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
import { Eyebrow, Section } from "@/components/ui/Section";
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

export function generateStaticParams() {
  return publishedProjects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const project = getPublishedProject((await params).slug);
  if (!project) return {};
  return pageMetadata({
    title: project.title,
    description: project.summary,
    path: `/work/${project.slug}`,
  });
}

const demos: Record<NonNullable<PublishedProject["demo"]>, () => ReactNode> = {
  bookflow: () => <BookFlowDemo />,
  "retail-analytics": () => <RetailAnalyticsDemo />,
  scenthunt: () => <ScentHuntDemo />,
};

/**
 * Project page: a text-only first screen, then the live demo (the page's one rich element, up to
 * 1024px wide), then how the prototype works beside a sticky heading, then the closing panel.
 */
export default async function ProjectPage({ params }: PageProps<"/work/[slug]">) {
  const project = getPublishedProject((await params).slug);
  if (!project) notFound();
  const service = getService(project.relatedService);

  /*
   * The "what you can see" note (it points at the demo "below") and the next step (the closing
   * panel says it) are left out here: the demo now sits directly above these facts.
   */
  const facts: Array<{ term: string; detail: ReactNode }> = [
    { term: "The problem", detail: project.problem },
    { term: "Approach", detail: project.approach },
    { term: "Limitations", detail: project.limitations },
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

      <Section labelledBy="about-project-title" reveal={false}>
        <div className="grid gap-8 md:gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
          <div data-reveal="" className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
            <Eyebrow className="-mb-1">About this prototype</Eyebrow>
            <h2 id="about-project-title" className="text-h2 text-ink">
              How it works
            </h2>
          </div>
          <div data-reveal="stagger" className="border-b border-line">
            {facts.map((f) => (
              <div
                key={f.term}
                className="grid gap-2 border-t border-line py-6 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-8"
              >
                <h3 className="text-label font-medium text-ink">{f.term}</h3>
                <p className="text-muted">{f.detail}</p>
              </div>
            ))}
          </div>
        </div>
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
