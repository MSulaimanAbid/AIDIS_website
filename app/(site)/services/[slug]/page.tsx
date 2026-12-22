import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata } from "@/lib/metadata";
import { notFound } from "next/navigation";
import { OrderReview } from "@/components/demos/OrderReview";
import { TryDemoLink } from "@/components/demos/TryDemoLink";
import { CtaPanel } from "@/components/blocks/CtaPanel";
import { serviceIcons } from "@/components/blocks/service-icons";
import { VisualFrame } from "@/components/blocks/VisualFrame";
import { PageHeader } from "@/components/sections/PageHeader";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Section, SectionHeading } from "@/components/ui/Section";
import { StatusLabel } from "@/components/ui/StatusLabel";
import { serviceVisuals, WebStoreVisual } from "@/components/visuals/ServiceVisuals";
import { getPublishedProject, projectHref, projectStatusLabel } from "@/content/projects";
import { getService, serviceHref, services } from "@/content/services";
import { PageTransition } from "@/components/motion/PageTransition";

/*
 * Every slug is prerendered from generateStaticParams, so navigations here never wait in
 * production. Opting out of instant-navigation validation keeps notFound() outside a Suspense
 * boundary, which preserves the 404 status for unknown slugs.
 */
export const instant = false;

export function generateStaticParams() {
  return services.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/services/[slug]">): Promise<Metadata> {
  const service = getService((await params).slug);
  if (!service) return {};
  return pageMetadata({
    title: service.title,
    description: service.summary,
    path: `/services/${service.slug}`,
  });
}

/*
 * Service page structure (Dec 2026 brief, trimmed from eight sections to five): first screen ·
 * the problem it solves and main capabilities · example or demo · what you receive · invitation
 * with links to the other services.
 */
export default async function ServicePage({ params }: PageProps<"/services/[slug]">) {
  const service = getService((await params).slug);
  if (!service) notFound();

  const Visual = serviceVisuals[service.slug];
  const index = services.findIndex((s) => s.slug === service.slug);
  const project = service.relatedProject ? getPublishedProject(service.relatedProject) : undefined;
  const hasDemo = service.demo === "order-review";

  return (
    <PageTransition>
      {/* 1. First screen: name, benefit, capabilities, actions and visual. */}
      <PageHeader
        eyebrow={`Service ${index + 1} of ${services.length}`}
        title={service.title}
        intro={<p>{service.summary}</p>}
        visual={
          <div data-parallax="media" data-parallax-depth="12">
            <VisualFrame label="Illustration · fictional data" bleed>
              <div className="aspect-[4/3]">
                <Visual />
              </div>
            </VisualFrame>
          </div>
        }
      >
        <div className="flex flex-col gap-3">
          <h2 className="text-xs leading-4 font-semibold tracking-[0.08em] text-on-night-muted uppercase">
            What we build
          </h2>
          <ul className="flex flex-wrap gap-2">
            {service.provides.map((p) => (
              <li
                key={p.title}
                className="inline-flex items-center gap-2 rounded-full glass-soft px-3.5 py-1.5 text-sm leading-5 font-medium text-white"
              >
                {p.icon && <Icon name={p.icon} className="size-4 text-lavender" />}
                {p.title}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex w-full flex-col gap-3 pt-2 sm:w-auto sm:flex-row">
          <ButtonLink href={service.ctaHref} variant="primary" size="lg">
            {service.ctaLabel}
          </ButtonLink>
          {hasDemo ? (
            <TryDemoLink />
          ) : (
            <ButtonLink href="#example" variant="secondary" size="lg">
              See an example
            </ButtonLink>
          )}
        </div>
      </PageHeader>

      {/* 2. The business problem, and what AIDIS builds for it. */}
      <Section labelledBy="problem-title">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-20">
          <div className="flex flex-col gap-6">
            <SectionHeading
              id="problem-title"
              eyebrow="The problem it solves"
              title={service.openingQuestion}
              // The question runs long: a step smaller on phones (26px) so it fits in about three lines.
              titleClassName="max-md:text-[1.625rem] max-md:leading-[2rem]"
            />
            <p className="measure text-body text-muted">{service.explanation}</p>
          </div>
          <ul data-reveal="stagger" className="flex flex-col">
            {service.problems.map((p) => (
              <li key={p.title} className="flex gap-4 border-t border-line py-6 last:border-b">
                <Icon name="warning" className="mt-1 size-5 shrink-0 text-lavender" />
                <div>
                  <h3 className="text-label font-semibold text-white">{p.title}</h3>
                  <p className="mt-1.5 text-muted">{p.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      {/* 3. Example or demo */}
      <Section id="example" labelledBy="example-title" tone="tinted" className="scroll-mt-20">
        <div
          className={
            hasDemo || project || service.slug === "web"
              ? "grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-start lg:gap-16"
              : undefined
          }
        >
          <div className="flex flex-col gap-6">
            <SectionHeading id="example-title" eyebrow="Example" title="What this can look like" />
            <p className="measure text-body text-muted md:text-lead">{service.example}</p>
          </div>

          {hasDemo && <OrderReview />}

          {service.slug === "web" && (
            <div data-parallax="media" data-parallax-depth="10">
              <VisualFrame tone="light" label="Illustration · fictional store" bleed>
                <WebStoreVisual />
              </VisualFrame>
            </div>
          )}

          {!hasDemo && project && (
            <article className="rounded-card border border-line bg-surface p-6 shadow-card md:p-8">
              <StatusLabel tone="brand">{projectStatusLabel[project.status]}</StatusLabel>
              <h3 className="mt-5 text-subtitle font-medium text-white">
                Try the {project.title} prototype
              </h3>
              <p className="mt-2 text-muted">{project.summary}</p>
              <p className="mt-4 text-label text-muted">{project.approach}</p>
              <ButtonLink href={`${projectHref(project.slug)}#demo`} className="mt-6" arrow>
                Open the demo
              </ButtonLink>
            </article>
          )}
        </div>
      </Section>

      {/* 4. What you receive, what you provide, what is not included — one panel. */}
      <Section labelledBy="deliverables-title">
        <SectionHeading id="deliverables-title" eyebrow="Deliverables" title="What you receive" />
        <div
          data-reveal
          className="mt-12 grid gap-10 rounded-panel border border-line bg-surface p-7 md:mt-14 md:p-10 lg:grid-cols-3 lg:gap-12"
        >
          <section aria-labelledby="output-title">
            <h3 id="output-title" className="text-label font-semibold text-white">
              You receive
            </h3>
            <p className="mt-3 text-muted">{service.output}</p>
          </section>
          <section aria-labelledby="inputs-title">
            <h3 id="inputs-title" className="text-label font-semibold text-white">
              What you provide
            </h3>
            <ul className="mt-3 flex flex-col gap-2.5 text-muted">
              {service.inputs.map((item) => (
                <li key={item} className="flex gap-3">
                  <Icon name="check" className="mt-1 size-4 shrink-0 text-lavender" />
                  {item}
                </li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="exclusions-title">
            <h3 id="exclusions-title" className="text-label font-semibold text-white">
              Not included
            </h3>
            <ul className="mt-3 flex flex-col gap-2.5 text-muted">
              {service.exclusions.map((item) => (
                <li key={item} className="flex gap-3">
                  <Icon name="close" className="mt-1 size-4 shrink-0 text-line-strong" />
                  {item}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </Section>

      {/* 5. Invitation, then the other four services as a quiet link row. */}
      <CtaPanel
        id="pilot-cta-title"
        eyebrow="Paid pilot"
        title={`Start with a paid pilot for ${service.shortName}`}
        text={
          <p>
            Pick one workflow, agree the scope and fee, then review the result together before
            anything grows.
          </p>
        }
        action={{ href: service.ctaHref, label: service.ctaLabel }}
        afterLightSection
      />
      <nav aria-labelledby="other-services-title" className="container-site pb-20 md:pb-24">
        <div className="flex flex-col gap-4 border-t border-line pt-8 md:flex-row md:items-center md:gap-8">
          <h2
            id="other-services-title"
            className="shrink-0 text-sm leading-5 font-semibold tracking-[0.08em] text-on-night-muted uppercase"
          >
            Other services
          </h2>
          <ul className="flex flex-wrap gap-x-8 gap-y-1">
            {services
              .filter((s) => s.slug !== service.slug)
              .map((s) => (
                <li key={s.slug}>
                  <Link
                    href={serviceHref(s.slug)}
                    className="group inline-flex min-h-11 items-center gap-2 font-medium text-white transition-colors duration-200 hover:text-lavender"
                  >
                    <Icon name={serviceIcons[s.slug]} className="size-4 text-lavender" />
                    {s.title}
                  </Link>
                </li>
              ))}
          </ul>
        </div>
      </nav>
    </PageTransition>
  );
}
