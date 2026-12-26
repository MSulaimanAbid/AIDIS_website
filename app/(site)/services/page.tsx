/**
 * @file The Services overview page ("/services").
 *
 * What it does: shows the pixel hero, a numbered index of the five services, a catalogue row
 * for each service with its preview and details, the paid-pilot process and a closing call to
 * action.
 *
 * Why it exists: it lets visitors compare all services in one place and go on to a service page,
 * a prototype or the contact page.
 */
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { CtaPanel } from "@/components/blocks/CtaPanel";
import { PilotProcess } from "@/components/sections/HomeSections";
import { PixelHero } from "@/components/sections/PixelHero";
import { ServicesArt } from "@/components/visuals/pixel/PixelArt";
import { ButtonLink, PixelArrow, TextLink } from "@/components/ui/Button";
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

/** Page title, description and canonical path for search engines and share cards. */
export const metadata: Metadata = pageMetadata({
  title: "Services",
  description:
    "AI development, custom software, web development, data analytics and automation for startups, online retailers and growing businesses.",
  path: "/services",
});

/** Heading spacing to the content: 32px on phones, 40px from 768px, 48px from 1024px. */
const afterHeading = "mt-8 md:mt-10 lg:mt-12";

/** One entry of the services list, taken from its type so it always matches the content. */
type Service = (typeof services)[number];

/**
 * Finds the prototype a visitor can try for a service.
 *
 * Input: `s`, one service.
 * Output: `{ label, href }` for the prototype link, or null when there is none.
 *
 * Why: Automation's order review lives on its own service page; the others link to their
 * project's live demo. Web Development has none.
 */
function prototypeFor(s: Service): { label: string; href: string } | null {
  if (s.demo === "order-review") {
    return { label: "Order payment review", href: `${serviceHref(s.slug)}#example` };
  }
  const project = s.relatedProject ? getPublishedProject(s.relatedProject) : undefined;
  return project ? { label: project.title, href: `${projectHref(project.slug)}#demo` } : null;
}

/**
 * The "Try ..." link for a service.
 *
 * Input: `s`, one service.
 * Output: a link such as "Try ScentHunt", or a "No prototype yet" note.
 *
 * Why: points visitors to a working prototype when one exists.
 */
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
 * The numbered index of the five services.
 *
 * Input: none (reads `services`).
 * Output: a Section with one numbered row per service, each linking down to its catalogue entry.
 *
 * Why: the five services as a numbered list (the About page's principle list design), right
 * under the first screen: "Explore services" lands here, and each row jumps to that service's
 * entry in the catalogue below (`#service-<slug>`; same page, no transition). The whole row is
 * the link.
 */
function ServiceIndex() {
  return (
    <Section id="services-list" labelledBy="services-list-title" className="section-anchor">
      <SectionHeading
        id="services-list-title"
        eyebrow="Our services"
        title="Five services"
        intro="Choose one to see what it covers, what we build and where to see it working."
      />
      <ol data-reveal="stagger" className={`${afterHeading} border-b border-line`}>
        {services.map((s, i) => (
          <li key={s.slug} className="group relative border-t border-line">
            <div className="grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-start gap-x-4 py-6 md:py-8">
              <span
                // Row number shown as two digits: 01 to 05.

                aria-hidden="true"
                className="inline-flex size-9 items-center justify-center border-2 border-outline bg-lavender-fill pixel text-pixel text-lavender-ink shadow-px-sm"
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <div>
                <h3 className="text-h3 text-ink">
                  <a
                    // The link's ::after covers the whole row, so the row is clickable and shows the focus outline.

                    href={`#service-${s.slug}`}
                    className="transition-colors duration-150 group-hover:text-lavender after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-offset-2 focus-visible:after:outline-lavender"
                  >
                    {s.title}
                  </a>
                </h3>
                <p className="mt-2 measure text-muted">{s.summary}</p>
              </div>
              <PixelArrow className="mt-3 rotate-90 text-faint transition-colors duration-150 group-hover:text-lavender" />
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}

/**
 * The service catalogue.
 *
 * Input: none (reads `services`).
 * Output: a Section with one wide row per service: preview, summary, problems, what we build
 * and links.
 *
 * Why: one wide row per service, the preview (the service page's fictional-data illustration in
 * a retro window) on one side and the description on the other, alternating: first service text
 * left and image right, the second the other way round, and so on. Rows are joined by pixel
 * rules so the five read as one catalogue. From 768px the two sides sit next to each other
 * (wider text column from 1024px); on phones the image comes first, then the text.
 */
function ServiceCatalog() {
  return (
    <Section id="catalog" labelledBy="catalog-title" tone="night" className="section-anchor">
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
              className="section-anchor border-t-2 border-rule py-12 md:py-16 lg:py-20"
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
                    <ButtonLink
                      // Screen readers hear which service the link is for.
                      href={serviceHref(s.slug)}
                      variant="cream"
                      arrow
                    >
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
      <CardTouchMotion
        // On touch screens, animates each preview as it scrolls into view (no hover there).
        selector=".preview-hover"
      />
    </Section>
  );
}

/** Typed one at a time in the first screen (Dec 2026 hero brief). */
const servicesSentences = [
  "We build tools around your workflow.",
  "We automate repetitive business tasks.",
  "We turn scattered data into useful insights.",
  "We create software that works for your team.",
] as const;

/**
 * Renders the Services overview page.
 *
 * Input: none.
 * Output: the hero, service index, catalogue, pilot process and closing panel inside a
 * PageTransition.
 *
 * Why: Next.js renders this default export for "/services".
 */
export default function ServicesPage() {
  return (
    <PageTransition>
      {/* A focused first screen: the heading, one line and the two actions. The listing follows. */}
      <PixelHero
        page="/services"
        labelledBy="page-title"
        tone="deep"
        eyebrow="Services"
        sentences={servicesSentences}
        footnote="AI · Software · Automation · Data · Web"
        primary={{ href: "#services-list", label: "Explore services" }}
        secondary={{ href: "/work", label: "View our work" }}
        art={<ServicesArt />}
      />

      <ServiceIndex />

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
