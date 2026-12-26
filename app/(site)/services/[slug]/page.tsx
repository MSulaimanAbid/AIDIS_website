/**
 * @file One service page ("/services/[slug]"), e.g. /services/automation.
 *
 * What it does: looks up the service from the URL, builds its metadata, and renders the full
 * service page: first screen, the problem, the approach, what we build, an example, what you
 * receive, other services and a paid-pilot invitation.
 *
 * Why it exists: each of the five services needs its own detailed page; one template fills them
 * all from content/services.
 */
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { notFound } from "next/navigation";
import { OrderReview } from "@/components/demos/OrderReview";
import { TryDemoLink } from "@/components/demos/TryDemoLink";
import { CtaPanel } from "@/components/blocks/CtaPanel";
import { RelatedServices } from "@/components/blocks/RelatedServices";
import { VisualFrame } from "@/components/blocks/VisualFrame";
import { HeaderActions, PageHeader } from "@/components/sections/PageHeader";
import { ButtonLink, TextLink } from "@/components/ui/Button";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Section, SectionHeading } from "@/components/ui/Section";
import { serviceExcerpts } from "@/components/visuals/DemoExcerpts";
import { serviceVisuals, WebStoreVisual } from "@/components/visuals/ServiceVisuals";
import { getService, services } from "@/content/services";
import { getPublishedProject, projectHref } from "@/content/projects";
import { Steps } from "@/components/blocks/Steps";
import { pilotSteps } from "@/components/sections/HomeSections";
import { CardBar, WindowBar } from "@/components/ui/Window";
import { PageTransition } from "@/components/motion/PageTransition";

/*
 * Every slug is prerendered from generateStaticParams, so navigations here never wait in
 * production. Opting out of instant-navigation validation keeps notFound() outside a Suspense
 * boundary, which preserves the 404 status for unknown slugs.
 */
export const instant = false;

/**
 * Lists every service slug for prerendering.
 *
 * Input: none.
 * Output: an array of `{ slug }` objects, one per service.
 *
 * Why: Next.js builds a static page for each slug at build time, so these pages load instantly.
 */
export function generateStaticParams() {
  return services.map((s) => ({ slug: s.slug }));
}

/**
 * Builds the page metadata for one service.
 *
 * Input: `params`, a Promise holding the route's `slug`.
 * Output: a Promise of the Metadata (title, description, canonical path), or `{}` for an
 * unknown slug.
 *
 * Why: each service page needs its own title and description in search results and share
 * cards; an unknown slug gets nothing because the page itself returns a 404.
 */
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

/** Heading spacing to the content: 32px on phones, 40px from 768px, 48px from 1024px. */
const afterHeading = "mt-8 md:mt-10 lg:mt-12";

/**
 * A small icon placed at the start of a list item.
 *
 * Input: `name`, which icon to draw; `className`, its size and colour classes.
 * Output: the icon wrapped in a 24px-tall box.
 *
 * Why: an 18px icon centred on the first 24px line of the text beside it, so it lines up with
 * the first line even when the text wraps.
 */
function ListIcon({ name, className }: { name: IconName; className: string }) {
  return (
    <span className="flex h-6 shrink-0 items-center">
      <Icon name={name} className={className} />
    </span>
  );
}

/**
 * Renders one service page.
 *
 * Input: `params`, a Promise holding the route's `slug`.
 * Output: a Promise of the full service page inside a PageTransition; an unknown slug shows
 * the 404 page instead.
 *
 * Why: one template for all five services. Service page (retro redesign, Dec 2026): first
 * screen with what we build · the problem it solves · how we approach it · what we build, in
 * detail · the project example (the prototype's result, or the live demo for Automation) · what
 * you receive · other services · the paid pilot.
 */
export default async function ServicePage({ params }: PageProps<"/services/[slug]">) {
  const service = getService((await params).slug);
  if (!service) notFound();

  // Per-service pieces: the first-screen drawing, an optional demo excerpt, whether the live
  // order-review demo applies, and the related project (if one is set).
  const Visual = serviceVisuals[service.slug];
  const Excerpt = serviceExcerpts[service.slug];
  const hasDemo = service.demo === "order-review";
  const related = service.relatedProject ? getPublishedProject(service.relatedProject) : undefined;

  return (
    <PageTransition>
      {/* 1. First screen: where the page sits, name, benefit, actions, visual. ("What we build"
          has its own section below, so the first screen fits without scrolling.) */}
      <PageHeader
        breadcrumb={[{ label: "Services", href: "/services" }, { label: service.title }]}
        split="wide"
        title={service.title}
        intro={<p>{service.summary}</p>}
        visual={
          <div data-parallax="media" data-parallax-depth="12">
            <VisualFrame label="Illustration · fictional data" bleed>
              {/* The chart columns need a fixed height; the other drawings follow their content. Below
                  384px the canvas is too narrow for columns and the chart draws rows, which
                  size themselves (ProjectVisuals RetailVisual). */}
              <div
                className={
                  service.slug === "analytics"
                    ? "min-[24rem]:aspect-video lg:aspect-[16/11]"
                    : undefined
                }
              >
                <Visual />
              </div>
            </VisualFrame>
          </div>
        }
      >
        <HeaderActions>
          <ButtonLink href={service.ctaHref} variant="primary" size="lg">
            {service.ctaLabel}
          </ButtonLink>
          {hasDemo ? (
            <TryDemoLink />
          ) : (
            <TextLink href="#example" standalone>
              See an example
            </TextLink>
          )}
        </HeaderActions>
      </PageHeader>

      {/* 2. The business problem: the question, then its problems as small dark windows. */}
      <Section labelledBy="problem-title">
        <SectionHeading
          id="problem-title"
          eyebrow="The problem it solves"
          title={service.openingQuestion}
        />
        <ul data-reveal="stagger" className={`${afterHeading} grid gap-6 md:grid-cols-3`}>
          {service.problems.map((p) => (
            <li key={p.title} className="window flex flex-col on-panel">
              <WindowBar />
              <div className="p-5">
                <h3 className="text-label font-bold text-ink">{p.title}</h3>
                <p className="mt-2 text-muted">{p.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      {/* 3. How AIDIS approaches it: the service's own explanation, then the paid-pilot steps. */}
      <Section tone="deep" labelledBy="approach-title">
        <div className="grid gap-8 md:gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
          <SectionHeading
            id="approach-title"
            eyebrow="How we approach it"
            title={`How we work on ${service.shortName}`}
            intro={service.explanation}
          />
          <Steps layout="column" steps={pilotSteps} />
        </div>
      </Section>

      {/* 4. What we build: each deliverable with its description, as cream windows. */}
      <Section labelledBy="build-title">
        <SectionHeading id="build-title" eyebrow="What the service does" title="What we build" />
        <ul
          data-reveal="stagger"
          className={`${afterHeading} grid gap-6 sm:grid-cols-2 xl:grid-cols-4`}
        >
          {service.provides.map((p) => (
            <li key={p.title} className="window flex flex-col on-cream">
              <CardBar />
              <div className="flex flex-col gap-3 p-5">
                <span
                  aria-hidden="true"
                  className="flex size-10 items-center justify-center border-2 border-outline bg-titlebar text-cream"
                >
                  <Icon name={p.icon} className="size-5" />
                </span>
                <h3 className="text-h3 text-ink">{p.title}</h3>
                <p className="text-small text-muted">{p.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      {/* 5. The example: the prototype's result, the live demo, or the store illustration. */}
      <Section id="example" labelledBy="example-title" className="scroll-mt-20">
        <div className="grid gap-8 md:gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:gap-16">
          <div className="lg:sticky lg:top-32">
            <SectionHeading
              id="example-title"
              eyebrow="Project example"
              title="What this can look like"
              intro={service.example}
            />
            {related && (
              <TextLink href={projectHref(related.slug)} standalone className="mt-4">
                Read about {related.title}
              </TextLink>
            )}
          </div>

          {hasDemo && <OrderReview headingLevel="h3" />}

          {!hasDemo && Excerpt && (
            <div data-parallax="media" data-parallax-depth="10">
              <Excerpt />
            </div>
          )}

          {service.slug === "web" && (
            <div data-parallax="media" data-parallax-depth="10">
              <VisualFrame label="Illustration · fictional store" bleed>
                <WebStoreVisual />
              </VisualFrame>
            </div>
          )}
        </div>
      </Section>

      {/* 6. What you receive, what you provide, what is not included: three hairline columns. */}
      <Section labelledBy="deliverables-title">
        <SectionHeading id="deliverables-title" title="What you receive" />
        <div className={`${afterHeading} grid gap-8 md:grid-cols-2 lg:grid-cols-3 lg:gap-12`}>
          <section
            aria-labelledby="output-title"
            className="border-t border-line pt-6 md:col-span-2 lg:col-span-1"
          >
            <h3 id="output-title" className="text-label font-medium text-ink">
              You receive
            </h3>
            <p className="mt-3 measure text-muted">{service.output}</p>
          </section>
          <section aria-labelledby="inputs-title" className="border-t border-line pt-6">
            <h3 id="inputs-title" className="text-label font-medium text-ink">
              What you provide
            </h3>
            <ul className="mt-3 flex flex-col gap-3 text-muted">
              {service.inputs.map((item) => (
                <li key={item} className="flex gap-3">
                  <ListIcon name="check" className="size-4.5 text-muted" />
                  {item}
                </li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="exclusions-title" className="border-t border-line pt-6">
            <h3 id="exclusions-title" className="text-label font-medium text-ink">
              Not included
            </h3>
            <ul className="mt-3 flex flex-col gap-3 text-muted">
              {service.exclusions.map((item) => (
                <li key={item} className="flex gap-3">
                  <ListIcon name="close" className="size-4.5 text-faint" />
                  {item}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </Section>

      {/* 7. The other four services as plain links. */}
      <nav aria-labelledby="other-services-title" data-rhythm>
        <div
          data-reveal=""
          className="container-site grid gap-2 md:grid-cols-[12rem_minmax(0,1fr)] md:items-start md:gap-8"
        >
          <h2 id="other-services-title" className="text-small font-medium text-ink md:py-3">
            Other services
          </h2>
          <RelatedServices exclude={service.slug} />
        </div>
      </nav>

      {/* 8. Invitation to a paid pilot. */}
      <CtaPanel
        id="pilot-cta-title"
        variant="row"
        eyebrow="Paid pilot"
        title={`Start with a paid pilot for ${service.shortName}`}
        text={
          <p>
            Pick one workflow, agree the scope and fee, then review the result together before
            anything grows.
          </p>
        }
        action={{ href: service.ctaHref, label: service.ctaLabel }}
      />
    </PageTransition>
  );
}
