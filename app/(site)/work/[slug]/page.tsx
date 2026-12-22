import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata } from "@/lib/metadata";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { CtaPanel } from "@/components/blocks/CtaPanel";
import { VisualFrame } from "@/components/blocks/VisualFrame";
import { BookFlowDemo } from "@/components/demos/BookFlowDemo";
import { RetailAnalyticsDemo } from "@/components/demos/RetailAnalyticsDemo";
import { ScentHuntDemo } from "@/components/demos/ScentHuntDemo";
import { PageHeader } from "@/components/sections/PageHeader";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Eyebrow, Section, SectionHeading } from "@/components/ui/Section";
import { projectVisuals } from "@/components/visuals/ProjectVisuals";
import { getPublishedProject, projectStatusLabel, publishedProjects } from "@/content/projects";
import type { PublishedProject } from "@/content/schema";
import { getService } from "@/content/services";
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

export default async function ProjectPage({ params }: PageProps<"/work/[slug]">) {
  const project = getPublishedProject((await params).slug);
  if (!project) notFound();
  const service = getService(project.relatedService);
  const Visual = projectVisuals[project.slug];

  const facts: Array<{ term: string; detail: string; icon: Parameters<typeof Icon>[0]["name"] }> = [
    { term: "The problem", detail: project.problem, icon: "warning" },
    { term: "Approach", detail: project.approach, icon: "workflow" },
    { term: "What you can see", detail: project.evidence, icon: "search" },
    { term: "Limitations", detail: project.limitations, icon: "shield" },
    { term: "Next step", detail: project.nextStep, icon: "target" },
  ];

  return (
    <PageTransition>
      <PageHeader
        eyebrowBare
        eyebrow={
          <Link
            href="/work"
            className="inline-flex min-h-12 items-center gap-2 rounded-full glass-soft px-4 text-sm leading-5 font-medium text-lavender transition-colors duration-200 hover:border-lavender/60 hover:text-white max-lg:active:border-lavender/60 max-lg:active:text-white"
          >
            <Icon name="arrow-right" className="size-4 rotate-180" />
            All work
            <span className="text-on-night-muted" aria-hidden="true">
              ·
            </span>
            <span className="text-on-night-muted">{service?.title}</span>
          </Link>
        }
        title={project.title}
        intro={<p>{project.summary}</p>}
        visual={
          Visual && (
            <div data-parallax="media" data-parallax-depth="12">
              <VisualFrame label="Illustration · fictional data" bleed>
                <div className="aspect-[4/3]">
                  <Visual />
                </div>
              </VisualFrame>
            </div>
          )
        }
      >
        <p className="inline-flex items-center gap-2 text-sm leading-5 font-semibold text-lavender">
          <Icon name="sparkles" className="size-4" />
          {projectStatusLabel[project.status]}
        </p>
        <div className="flex w-full flex-col gap-3 pt-2 sm:w-auto sm:flex-row">
          {project.demo && (
            <ButtonLink href="#demo" variant="primary" size="lg">
              Try the prototype
            </ButtonLink>
          )}
          <ButtonLink href={project.ctaHref} variant="secondary" size="lg">
            {project.ctaLabel}
          </ButtonLink>
        </div>
      </PageHeader>

      <Section labelledBy="about-project-title">
        <SectionHeading
          id="about-project-title"
          eyebrow="About this prototype"
          title="How it works"
        />
        <dl data-reveal="stagger" className="mt-12 grid gap-x-16 md:mt-14 md:grid-cols-2">
          {facts.map((f) => (
            <div key={f.term} className="border-t border-line py-7">
              <dt className="flex items-center gap-3 text-label font-semibold text-white">
                <Icon name={f.icon} className="size-5 shrink-0 text-lavender" />
                {f.term}
              </dt>
              <dd className="mt-2 pl-8 text-muted">{f.detail}</dd>
            </div>
          ))}
        </dl>
      </Section>

      {project.demo && (
        <div id="demo" className="scroll-mt-16 py-16 md:py-20">
          <div className="container-site">
            <div className="mx-auto max-w-4xl">
              <Eyebrow>Interactive prototype · runs in your browser</Eyebrow>
              <div className="mt-6">{demos[project.demo]()}</div>
            </div>
          </div>
        </div>
      )}

      <CtaPanel
        id="project-cta-title"
        title="Want to test this on your own data?"
        text={<p>{project.nextStep}</p>}
        action={{ href: project.ctaHref, label: project.ctaLabel }}
      />
    </PageTransition>
  );
}
