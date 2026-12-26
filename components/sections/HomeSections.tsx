/**
 * @file The homepage's sections below the hero (plus the paid-pilot steps reused on Services).
 *
 * What it does: exports one component per homepage band (services, featured
 * projects, process, about, contact) and the `PilotProcess` section.
 *
 * Why it exists: the homepage only previews AIDIS and links to the full pages,
 * so these short sections are kept together and the page file stays small.
 */
import Image from "next/image";
import Link from "next/link";
import { serviceIcons } from "@/components/blocks/service-icons";
import { Steps } from "@/components/blocks/Steps";
import { ProjectCard } from "@/components/blocks/ProjectCard";
import { CardTouchMotion } from "@/components/motion/CardTouchMotion";
import { ButtonLink, TextLink } from "@/components/ui/Button";
import { CardAction, stretchedLinkClasses } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { HeadingRow, Section, SectionHeading } from "@/components/ui/Section";
import { CardBar, Window } from "@/components/ui/Window";
import { projectVisuals } from "@/components/visuals/ProjectVisuals";
import { projectHref, projectStatusLabel, projects, publishedProjects } from "@/content/projects";
import { getService, serviceHref, services } from "@/content/services";
import { cn } from "@/lib/cn";
import { primaryAction, site } from "@/lib/site";
import mark from "@/public/brand/aidis-mark-white.png";
import { ProcessTimeline } from "./ProcessTimeline";

/*
 * Homepage sections (retro redesign, 24 Dec 2026, after the concept video; corrected the same day
 * to a multi-page site): the homepage only introduces AIDIS and points to the dedicated pages.
 * Under the hero, the bands alternate between deep purple and near-black: What we do (five small
 * cream service windows) · Featured projects (the three prototypes) · How we work (four-step
 * timeline) · About AIDIS (a short introduction) · Contact (a call to the Contact page, on deep purple). The full
 * library lives on /work, the studio details on /about and the form on /contact.
 * The Services page reuses PilotProcess.
 */

/** Heading spacing to the content: 32px on phones, 40px from 768px, 48px from 1024px. */
const afterHeading = "mt-8 md:mt-10 lg:mt-12";

/**
 * What we do: the five services as small cream windows, five across from 1280px.
 *
 * Input: none (reads `services` from content).
 * Output: the "#services" section with one linked card per service.
 *
 * Why: gives a quick overview of every service and a path to each service page;
 * the hero's "Explore AIDIS" button scrolls here.
 */
export function ServicesSection() {
  return (
    <Section id="services" tone="deep" labelledBy="services-title" className="section-anchor">
      <HeadingRow
        link={
          <TextLink href="/services" standalone>
            All services
          </TextLink>
        }
      >
        <SectionHeading
          id="services-title"
          eyebrow="What we do"
          title="Five ways we build for your business."
        />
      </HeadingRow>
      <ul
        data-reveal="stagger"
        className={cn(
          afterHeading,
          "grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 xl:gap-5",
        )}
      >
        {services.map((s, i) => (
          // The fifth card spans both columns on the two-column layout so no gap is left.
          <li key={s.slug} className={cn(i === 4 && "sm:max-xl:col-span-2 lg:max-xl:col-span-1")}>
            <article className="window card-interactive relative flex h-full flex-col on-cream">
              <CardBar />
              <div className="flex flex-1 flex-col p-5">
                <span
                  aria-hidden="true"
                  className="flex size-10 items-center justify-center border-2 border-outline bg-cream-ink text-cream"
                >
                  <Icon name={serviceIcons[s.slug]} className="size-5" />
                </span>
                <h3 className="mt-4 text-h3 text-ink">
                  <Link
                    // Stretched link: the whole card is clickable through this one link.
                    href={serviceHref(s.slug)}
                    className={stretchedLinkClasses}
                  >
                    {s.title}
                  </Link>
                </h3>
                <p className="mt-2 flex-1 text-small text-muted">{s.summary}</p>
                <CardAction className="mt-5">Learn more</CardAction>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </Section>
  );
}

/**
 * Featured projects: the three interactive prototypes as dark project windows, each opening
 * its own page, and a line pointing to the full library on /work (which also lists the projects
 * still in research).
 *
 * Input: none (reads `publishedProjects` and `projects` from content).
 * Output: the "#work" section with the prototype cards and a library link.
 *
 * Why: shows real, openable work on the homepage while being clear that the
 * remaining projects are still in research.
 */
export function FeaturedPrototypes() {
  // Name-only projects (not yet openable) are counted for the "N more in research" line.
  const named = projects.filter((p) => p.kind === "named").length;
  return (
    <Section id="work" tone="night" labelledBy="work-title" className="scroll-mt-16">
      <HeadingRow
        link={
          <TextLink href="/work" standalone>
            Open the project library
          </TextLink>
        }
      >
        <SectionHeading
          id="work-title"
          eyebrow="Featured projects"
          title="Browse our software."
          intro="Interactive prototypes built by AIDIS. They run in your browser on fictional data, so no client data or results are shown."
        />
      </HeadingRow>
      <ul
        data-reveal="stagger"
        className={cn(afterHeading, "grid gap-6 md:grid-cols-2 lg:grid-cols-3")}
      >
        {publishedProjects.map((p, i) => {
          // The illustration component for this project, if one exists.
          const Visual = projectVisuals[p.slug];
          return (
            // The third card spans the full width on the two-column tablet layout.
            <li key={p.slug} className={cn(i === 2 && "md:max-lg:col-span-2")}>
              <ProjectCard
                featured
                title={p.title}
                description={p.summary}
                category={getService(p.relatedService)?.title ?? "Prototype"}
                status={{ label: projectStatusLabel[p.status], tone: "brand" }}
                visual={Visual ? <Visual /> : null}
                href={projectHref(p.slug)}
                cta={`Open ${p.title}`}
              />
            </li>
          );
        })}
      </ul>
      <CardTouchMotion />
      <p className="mt-10 text-small text-muted">
        {named} more projects are in research; the{" "}
        <TextLink href="/work#in-progress">project library</TextLink> lists them with their status.
      </p>
    </Section>
  );
}

/** Company profile "How a paid pilot works" (Services page). */
export const pilotSteps = [
  {
    title: "Define the result",
    text: "Pick one workflow, a sample input and a test that shows whether the output is correct.",
  },
  {
    title: "Agree on scope",
    text: "Set the fee, timeline, access requirements and exclusions before development begins.",
  },
  {
    title: "Review together",
    text: "Test the result with your team, resolve agreed issues and hand over the files and operating instructions.",
  },
] as const;

/**
 * Services page: how a paid pilot works, as numbered pixel steps.
 *
 * Input: optional `headingId` (default "pilot-title") for the section heading.
 * Output: the "#how-we-work" section with the three pilot steps.
 *
 * Why: explains the low-risk way to start working with AIDIS; the id is
 * configurable so the section can be reused without duplicate ids.
 */
export function PilotProcess({ headingId = "pilot-title" }: { headingId?: string }) {
  return (
    <Section labelledBy={headingId} id="how-we-work" tone="deep" className="scroll-mt-16">
      <HeadingRow
        link={
          <TextLink href="/about" standalone>
            More about how we work
          </TextLink>
        }
      >
        <SectionHeading
          id={headingId}
          eyebrow="Paid pilot"
          title="How a paid pilot works"
          intro="Map the task. Test a small version. Review the result together."
        />
      </HeadingRow>
      <Steps className={afterHeading} steps={pilotSteps} />
    </Section>
  );
}

/**
 * How we work: "From first call to launch", the four-step timeline.
 *
 * Input: none.
 * Output: the homepage "#how-we-work" section with `ProcessTimeline`.
 *
 * Why: shows visitors what working with AIDIS looks like from start to finish.
 */
export function ProcessSection() {
  return (
    <Section id="how-we-work" tone="deep" labelledBy="process-title" className="scroll-mt-16">
      <SectionHeading id="process-title" eyebrow="How we work" title="From first call to launch." />
      <ProcessTimeline className={cn(afterHeading, "lg:mt-16")} />
    </Section>
  );
}

/**
 * About AIDIS: the approved summary and a short pointer to the About page, beside a small
 * cream window with the supplied logo and the official tagline. The studio card, approach,
 * capabilities and tools are on /about.
 *
 * Input: none (reads `site` details).
 * Output: a section with the summary, an About link and the logo window.
 *
 * Why: a brief introduction on the homepage that leads to the full About page.
 */
export function AboutStrip() {
  return (
    <Section tone="night" labelledBy="about-strip-title">
      <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
        <div className="flex flex-col items-start gap-6">
          <SectionHeading
            id="about-strip-title"
            eyebrow="About AIDIS"
            title="Technology built around real business problems."
            intro={site.summary}
          />
          <TextLink href="/about" standalone>
            More about AIDIS
          </TextLink>
        </div>
        <Window
          label="Readme.txt"
          className="shadow-px-lg"
          bodyClassName="flex items-center gap-5 p-6"
        >
          <span className="relative block size-16 shrink-0 border-2 border-outline bg-deep p-2">
            <span className="relative block size-full">
              <Image
                // Empty alt: the logo is decorative because the studio name follows as text.
                src={mark}
                alt=""
                fill
                sizes="48px"
                className="object-contain"
              />
            </span>
          </span>
          <span className="flex min-w-0 flex-col gap-1">
            <span className="font-display text-2xl tracking-wide uppercase">{site.name}</span>
            <span className="pixel text-pixel text-muted">{site.tagline}</span>
          </span>
        </Window>
      </div>
    </Section>
  );
}

/**
 * Contact: "Let's build something useful." A short invitation in a cream window that leads
 * to the Contact page, where the inquiry form lives.
 *
 * Input: none (reads `primaryAction`).
 * Output: the "#contact" section with the primary contact button and a services link.
 *
 * Why: ends the homepage with a clear next step without embedding the full form.
 */
export function ContactSection() {
  return (
    <Section id="contact" tone="deep" labelledBy="home-contact-title" className="scroll-mt-16">
      <Window
        label="New_project.exe"
        className="mx-auto max-w-3xl shadow-px-lg"
        bodyClassName="flex flex-col items-center gap-6 p-6 text-center sm:p-10"
      >
        <SectionHeading
          id="home-contact-title"
          eyebrow="Contact"
          title="Let’s build something useful."
          intro="Describe one task your team runs and an example of the result you need."
          align="center"
        />
        <div className="flex flex-col items-center gap-3 sm:flex-row sm:gap-6">
          <ButtonLink href={primaryAction.href} variant="primary" size="lg" arrow>
            {primaryAction.label}
          </ButtonLink>
          <TextLink href="/services" standalone>
            Compare services
          </TextLink>
        </div>
      </Window>
    </Section>
  );
}
