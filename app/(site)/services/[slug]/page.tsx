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

/** Heading spacing to the content: 32px on phones, 40px from 768px, 48px from 1024px. */
const afterHeading = "mt-8 md:mt-10 lg:mt-12";

/** An 18px icon centred on the first 24px line of the text beside it. */
function ListIcon({ name, className }: { name: IconName; className: string }) {
  return (
    <span className="flex h-6 shrink-0 items-center">
      <Icon name={name} className={className} />
    </span>
  );
}

/*
 * Service page (unslop redesign, Dec 2026): first screen with what we build · the problem it
 * solves · the example (the prototype's result, or the live demo for Automation) · what you
 * receive · other services · the paid-pilot invitation.
 */
export default async function ServicePage({ params }: PageProps<"/services/[slug]">) {
  const service = getService((await params).slug);
  if (!service) notFound();

  const Visual = serviceVisuals[service.slug];
  const Excerpt = serviceExcerpts[service.slug];
  const hasDemo = service.demo === "order-review";

  return (
    <PageTransition>
      {/* 1. First screen: where the page sits, name, benefit, what we build, actions, visual. */}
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
        <div className="w-full">
          <h2 className="text-small font-medium text-ink">What we build</h2>
          <ul className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {service.provides.map((p) => (
              <li key={p.title} className="flex gap-3 text-ink">
                {p.icon && <ListIcon name={p.icon} className="size-4.5 text-muted" />}
                {p.title}
              </li>
            ))}
          </ul>
        </div>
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

      {/*
       * 2. The business problem: the question and explanation, then the three problems on
       * hairlines: stacked on phones, three across from 768px, a column beside the question from
       * 1280px (at 1024px the half-width question would run to six lines).
       */}
      <Section labelledBy="problem-title">
        <div className="grid gap-8 md:gap-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:gap-16">
          <div className="flex flex-col gap-6">
            <SectionHeading
              id="problem-title"
              eyebrow="The problem it solves"
              title={service.openingQuestion}
            />
            <p className="measure text-body text-muted">{service.explanation}</p>
          </div>
          <ul
            data-reveal="stagger"
            className="grid md:grid-cols-3 md:gap-x-8 xl:flex xl:flex-col xl:gap-0"
          >
            {service.problems.map((p) => (
              <li
                key={p.title}
                className="border-t border-line py-6 last:border-b md:pb-0 md:last:border-b-0 xl:pb-6 xl:last:border-b"
              >
                <h3 className="text-label font-medium text-ink">{p.title}</h3>
                <p className="mt-2 text-muted">{p.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      {/* 3. The example: the prototype's result, the live demo, or the store illustration. */}
      <Section id="example" labelledBy="example-title" className="scroll-mt-20">
        <div className="grid gap-8 md:gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:gap-16">
          <div className="lg:sticky lg:top-32">
            <SectionHeading
              id="example-title"
              title="What this can look like"
              intro={service.example}
            />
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

      {/* 4. What you receive, what you provide, what is not included: three hairline columns. */}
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

      {/* 5. The other four services as plain links. */}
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

      {/* 6. Invitation to a paid pilot. */}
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
