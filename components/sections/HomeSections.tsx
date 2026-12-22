import Link from "next/link";
import type { ReactNode } from "react";
import { CtaPanel } from "@/components/blocks/CtaPanel";
import { OrderReview } from "@/components/demos/OrderReview";
import { ProjectCard } from "@/components/blocks/ProjectCard";
import { serviceIcons } from "@/components/blocks/service-icons";
import { Steps } from "@/components/blocks/Steps";
import { TextLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Section, SectionHeading } from "@/components/ui/Section";
import { projectVisuals } from "@/components/visuals/ProjectVisuals";
import { featuredProjects, projectHref, projectStatusLabel } from "@/content/projects";
import { getService, serviceHref, services, type ServiceSlug } from "@/content/services";
import { cn } from "@/lib/cn";

/** Section heading with an optional link aligned to its right from 768px. */
function HeadingRow({ children, link }: { children: ReactNode; link?: ReactNode }) {
  return (
    <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
      {children}
      {link && <p className="shrink-0 md:pb-1">{link}</p>}
    </div>
  );
}

/**
 * The interactive order review ("Try the demo" in the first screen scrolls here). Text on the left
 * stays in view on desktop while the demo grows as visitors open more rows.
 */
export function DemoSection() {
  return (
    <Section labelledBy="demo-title">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)] lg:items-start lg:gap-16">
        <div className="flex flex-col gap-6 lg:sticky lg:top-32">
          <SectionHeading
            id="demo-title"
            eyebrow="Try it"
            title="See one daily task handled"
            intro="Cash-on-delivery orders compared with courier payments. Instead of checking every row, your team sees only the orders that need a person — with the reason for each."
          />
          <p>
            <TextLink href={serviceHref("automation")}>How Automation works</TextLink>
          </p>
        </div>
        <OrderReview headingLevel="h3" />
      </div>
    </Section>
  );
}

/** Three common problems, each routed to its service (roadmap §8.1). */
const problems: ReadonlyArray<{ title: string; text: string; service: ServiceSlug }> = [
  {
    title: "Matching payments",
    text: "Find cash-on-delivery orders where the courier payment is short or missing.",
    service: "automation",
  },
  {
    title: "Preparing reports",
    text: "Give managers a dashboard instead of rebuilding the same report every week.",
    service: "analytics",
  },
  {
    title: "Building an internal tool",
    text: "Bring orders, inventory and approvals into one place your team can share.",
    service: "software",
  },
];

export function ProblemLinks() {
  return (
    <Section labelledBy="problems-title" tone="tinted">
      <SectionHeading
        id="problems-title"
        eyebrow="Start with one task"
        title="Which of these takes your team the most time?"
      />
      <ul data-reveal="stagger" className="mt-10 grid gap-4 md:mt-12 md:gap-6 lg:grid-cols-3">
        {problems.map((p) => (
          <li key={p.title}>
            <Link
              href={serviceHref(p.service)}
              className="group card-interactive card-glow relative flex h-full flex-col rounded-card border border-line bg-surface p-6 md:p-7"
            >
              <span className="grid size-11 place-items-center rounded-lg bg-lavender-100 text-lavender transition-colors duration-160 group-hover:bg-primary group-hover:text-white">
                <Icon name={serviceIcons[p.service]} className="size-5.5" />
              </span>
              <span className="mt-5 text-subtitle font-semibold text-white">{p.title}</span>
              <span className="mt-2 flex-1 text-muted">{p.text}</span>
              <span className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-4 text-label font-semibold text-lavender">
                {getService(p.service)?.title}
                <Icon name="arrow-right" className="arrow-nudge size-5 shrink-0" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}

/**
 * The five services. Two wide cards then three narrow ones from 1024px, so no card sits alone;
 * at 768px the fifth card spans both columns.
 */
export function ServicesOverview({ headingLevel: H = "h3" }: { headingLevel?: "h2" | "h3" }) {
  return (
    <ul data-reveal="stagger" className="grid gap-4 md:grid-cols-2 md:gap-6 lg:grid-cols-6">
      {services.map((s, i) => (
        <li
          key={s.slug}
          className={cn(
            i < 2 ? "lg:col-span-3" : "lg:col-span-2",
            i === services.length - 1 && "md:col-span-2 lg:col-span-2",
          )}
        >
          <article className="group card-interactive card-glow relative flex h-full flex-col rounded-card border border-line bg-surface p-6 md:p-8">
            <span className="grid size-12 place-items-center rounded-xl bg-deep text-lavender transition-colors duration-160 group-hover:bg-primary group-hover:text-white">
              <Icon name={serviceIcons[s.slug]} className="size-6" />
            </span>
            <H className="mt-6 text-subtitle font-semibold text-white">
              <Link
                href={serviceHref(s.slug)}
                className="after:absolute after:inset-0 after:rounded-card focus-visible:shadow-none focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-offset-2 focus-visible:after:outline-(--focus-ring)"
              >
                {s.title}
              </Link>
            </H>
            <p className="mt-3 font-medium text-ink">{s.openingQuestion}</p>
            <p className="mt-2 flex-1 text-muted">{s.summary}</p>
            <p
              aria-hidden="true"
              className="mt-6 inline-flex items-center gap-1.5 text-label font-semibold text-lavender"
            >
              View service
              <Icon name="arrow-right" className="arrow-nudge size-4" />
            </p>
          </article>
        </li>
      ))}
    </ul>
  );
}

/**
 * The five services as cards (icon, name, the profile's one-sentence summary, link). Three then
 * two from 1024px, so each row fills the column. Used on the homepage and the Services page.
 */
export function ServiceGrid({ className }: { className?: string }) {
  return (
    <ul
      data-reveal="stagger"
      className={cn("grid gap-4 md:grid-cols-2 md:gap-6 lg:grid-cols-6", className)}
    >
      {services.map((s, i) => (
        <li
          key={s.slug}
          className={cn(
            i < 3 ? "lg:col-span-2" : "lg:col-span-3",
            i === services.length - 1 && "md:col-span-2 lg:col-span-3",
          )}
        >
          <article className="group card-interactive card-glow relative flex h-full flex-col rounded-card border border-line bg-surface p-5 max-md:grid max-md:grid-cols-[auto_minmax(0,1fr)] max-md:items-center max-md:gap-x-4 sm:p-6 md:p-8">
            <span className="grid size-11 place-items-center rounded-control border border-lavender/20 bg-lavender/10 text-lavender transition-colors duration-200 group-hover:border-lavender/40 group-hover:bg-primary group-hover:text-white">
              <Icon name={serviceIcons[s.slug]} className="size-5" />
            </span>
            <h3 className="text-subtitle font-medium text-white md:mt-8">
              <Link
                href={serviceHref(s.slug)}
                className="after:absolute after:inset-0 after:rounded-card focus-visible:shadow-none focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-offset-2 focus-visible:after:outline-(--focus-ring)"
              >
                {s.title}
              </Link>
            </h3>
            <p className="mt-4 flex-1 text-muted max-md:col-span-2 md:mt-3">{s.summary}</p>
            <p
              aria-hidden="true"
              className="mt-5 inline-flex items-center gap-1.5 text-label font-semibold text-lavender max-md:col-span-2 md:mt-8"
            >
              View service
              <Icon name="arrow-right" className="arrow-nudge size-4" />
            </p>
          </article>
        </li>
      ))}
    </ul>
  );
}

/** Homepage services. "Explore what we do" in the first screen scrolls here. */
export function ServicesSection() {
  return (
    <Section id="services" labelledBy="services-title" className="scroll-mt-16">
      <HeadingRow link={<TextLink href="/services">All services</TextLink>}>
        <SectionHeading
          id="services-title"
          eyebrow="What we do"
          title="Practical software, automation and reporting"
        />
      </HeadingRow>
      <ServiceGrid className="mt-10 md:mt-14" />
    </Section>
  );
}

export function SampleWorkflows() {
  return (
    <Section labelledBy="workflows-title" tone="tinted">
      <HeadingRow link={<TextLink href="/work">See all work and research</TextLink>}>
        <SectionHeading
          id="workflows-title"
          eyebrow="Featured work"
          title="Try three sample workflows"
          intro="These interactive prototypes use fictional data and run in your browser."
        />
      </HeadingRow>
      <ul data-reveal="stagger" className="mt-10 grid gap-6 md:mt-12 lg:grid-cols-3">
        {featuredProjects.map((p) => {
          const Visual = projectVisuals[p.slug];
          return (
            <li key={p.slug}>
              <ProjectCard
                href={`${projectHref(p.slug)}#demo`}
                cta="Open demo"
                title={p.title}
                description={p.summary}
                category={getService(p.relatedService)?.title ?? "Prototype"}
                status={{ label: projectStatusLabel[p.status], tone: "brand" }}
                visual={Visual ? <Visual /> : null}
                wideOnTablet
              />
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

/** Company profile "How a paid pilot works", introduced by the roadmap's process line. */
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

export function PilotProcess({ headingId = "pilot-title" }: { headingId?: string }) {
  return (
    <Section labelledBy={headingId} id="how-we-work">
      <HeadingRow link={<TextLink href="/about">More about how we work</TextLink>}>
        <SectionHeading
          id={headingId}
          eyebrow="How AIDIS works"
          title="How a paid pilot works"
          intro="Map the task. Test a small version. Review the result together."
        />
      </HeadingRow>
      <Steps className="mt-12 md:mt-16" steps={pilotSteps} />
    </Section>
  );
}

/**
 * Closing call to action. Pages pass their own copy so the same words don't repeat site-wide;
 * the defaults are the homepage's.
 */
export function ClosingInvitation({
  title = "What task takes your team the most time?",
  text = "Send a brief description and one example of the result you need.",
  action = { href: "/contact", label: "Tell us about one task" },
  afterLightSection = false,
}: {
  title?: string;
  text?: string;
  action?: { href: string; label: string };
  afterLightSection?: boolean;
} = {}) {
  return (
    <CtaPanel
      id="invite-title"
      title={title}
      text={<p>{text}</p>}
      action={action}
      afterLightSection={afterLightSection}
    />
  );
}
