import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { CtaPanel } from "@/components/blocks/CtaPanel";
import { PilotProcess } from "@/components/sections/HomeSections";
import { HeaderActions, PageHeader } from "@/components/sections/PageHeader";
import { ButtonLink, TextLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Section, SectionHeading } from "@/components/ui/Section";
import { Window } from "@/components/ui/Window";
import { serviceVisuals } from "@/components/visuals/ServiceVisuals";
import { serviceIcons } from "@/components/blocks/service-icons";
import { getPublishedProject, projectHref } from "@/content/projects";
import { serviceHref, services } from "@/content/services";
import { CardTouchMotion } from "@/components/motion/CardTouchMotion";
import { PageTransition } from "@/components/motion/PageTransition";
import { cn } from "@/lib/cn";
import { primaryAction } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Services",
  description:
    "AI development, custom software, web development, data analytics and automation for startups, online retailers and growing businesses.",
  path: "/services",
});

/** Heading spacing to the content: 32px on phones, 40px from 768px, 48px from 1024px. */
const afterHeading = "mt-8 md:mt-10 lg:mt-12";

type Service = (typeof services)[number];

/**
 * The prototype to try for a service: Automation's order review lives on its own service page;
 * the others link to their project's live demo. Web Development has none.
 */
function prototypeFor(s: Service): { label: string; href: string } | null {
  if (s.demo === "order-review") {
    return { label: "Order payment review", href: `${serviceHref(s.slug)}#example` };
  }
  const project = s.relatedProject ? getPublishedProject(s.relatedProject) : undefined;
  return project ? { label: project.title, href: `${projectHref(project.slug)}#demo` } : null;
}

/** "Try ScentHunt": the prototype for a service, or a note that there is none yet. */
function TryIt({ s }: { s: Service }) {
  const prototype = prototypeFor(s);
  if (!prototype) return <p className="pixel text-pixel text-faint">No prototype yet</p>;
  return (
    <TextLink href={prototype.href} standalone>
      Try {prototype.label}
    </TextLink>
  );
}

/**
 * The service catalogue: one wide row per service, the preview (the service page's fictional-data
 * illustration in a retro window) on one side and the description on the other, alternating:
 * first service text left and image right, the second the other way round, and so on. Rows are
 * joined by pixel rules so the five read as one catalogue. From 768px the two sides sit next to
 * each other (wider text column from 1024px); on phones the image comes first, then the text.
 */
function ServiceCatalog() {
  return (
    <Section id="catalog" labelledBy="catalog-title" tone="night" className="scroll-mt-16">
      <SectionHeading
        id="catalog-title"
        eyebrow="Service catalogue"
        title="What each service covers"
        intro="The problem it answers, what we build and where to see it working."
      />
      <ol className={`${afterHeading} border-b-2 border-rule`}>
        {services.map((s, i) => {
          const Visual = serviceVisuals[s.slug];
          // Even rows (1st, 3rd, 5th): text left, image right. Odd rows: image left, text right.
          const imageRight = i % 2 === 0;
          return (
            <li
              key={s.slug}
              id={`service-${s.slug}`}
              data-side={imageRight ? "image-right" : "image-left"}
              className="scroll-mt-24 border-t-2 border-rule py-12 md:py-16 lg:py-20"
            >
              <article
                aria-labelledby={`title-${s.slug}`}
                className={cn(
                  "grid grid-cols-[minmax(0,1fr)] items-center gap-8 md:gap-10 lg:gap-16",
                  imageRight
                    ? "md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]"
                    : "md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]",
                )}
              >
                {/* The image comes first in the source, so phones show it above the text. */}
                <div
                  data-reveal=""
                  className={cn("md:row-start-1", imageRight ? "md:col-start-2" : "md:col-start-1")}
                >
                  <Window
                    tone="dark"
                    label={`${s.slug}.preview`}
                    // The pixel shadow falls on the outer side: right when the image is on the
                    // right, mirrored to the left when it is on the left (from 768px). Hover,
                    // focus or (touch) scrolling into view animates the preview (globals.css).
                    className={cn("preview-hover", !imageRight && "preview-mirror")}
                  >
                    <div
                      aria-hidden="true"
                      className="relative aspect-[4/3] overflow-hidden bg-night"
                    >
                      <div className="card-visual absolute inset-0">
                        <Visual />
                      </div>
                    </div>
                  </Window>
                </div>
                <div
                  data-reveal=""
                  className={cn(
                    "flex min-w-0 flex-col items-start gap-5 md:row-start-1",
                    imageRight ? "md:col-start-1" : "md:col-start-2",
                  )}
                >
                  <div className="flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="inline-flex size-9 shrink-0 items-center justify-center border-2 border-outline bg-titlebar text-cream"
                    >
                      <Icon name={serviceIcons[s.slug]} className="size-4.5" />
                    </span>
                    <p className="pixel text-pixel text-lavender">Service</p>
                  </div>
                  <h3 id={`title-${s.slug}`} className="text-h3 text-ink sm:text-h2">
                    {s.title}
                  </h3>
                  <p className="measure text-muted md:text-lead">{s.summary}</p>
                  <div className="flex measure flex-col gap-3 text-small">
                    <p className="text-ink">
                      <span className="font-bold">Problem it solves. </span>
                      {s.openingQuestion}
                    </p>
                    <ul className="flex flex-col gap-2 text-muted">
                      {s.problems.map((p) => (
                        <li key={p.title} className="flex gap-2.5">
                          <span
                            aria-hidden="true"
                            className="mt-2 size-1.5 shrink-0 bg-lavender-fill"
                          />
                          <span>
                            <span className="text-ink">{p.title}.</span> {p.text}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="w-full max-w-[36rem] border-t-2 border-dashed border-line-strong pt-5">
                    <p className="pixel text-pixel text-faint">What we build</p>
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {s.provides.map((p) => (
                        <li
                          key={p.title}
                          className="border-2 border-outline bg-raised px-2.5 py-1 text-small text-ink"
                        >
                          {p.title}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-2">
                    <ButtonLink href={serviceHref(s.slug)} variant="cream" arrow>
                      Learn more<span className="sr-only"> about {s.title}</span>
                    </ButtonLink>
                    <TryIt s={s} />
                  </div>
                </div>
              </article>
            </li>
          );
        })}
      </ol>
      <CardTouchMotion selector=".preview-hover" />
    </Section>
  );
}

export default function ServicesPage() {
  return (
    <PageTransition>
      {/* A focused first screen: the heading, one line and the two actions. The listing follows. */}
      <PageHeader
        fullScreen
        titleSize="hero"
        eyebrow="Services"
        title="Five ways we help your team work smarter"
        intro={<p>Each service starts with one workflow your team already runs.</p>}
      >
        <HeaderActions>
          <ButtonLink href={primaryAction.href} variant="primary" size="lg">
            {primaryAction.label}
          </ButtonLink>
          <TextLink href="#catalog" standalone>
            Browse the services
          </TextLink>
        </HeaderActions>
      </PageHeader>

      <ServiceCatalog />

      <PilotProcess />

      <CtaPanel
        id="services-cta-title"
        variant="row"
        title="Not sure which service fits?"
        text={<p>Describe the task and one example of the result you need.</p>}
        action={{ href: primaryAction.href, label: "Describe your task" }}
      />
    </PageTransition>
  );
}
