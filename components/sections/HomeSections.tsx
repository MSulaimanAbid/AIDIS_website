import Link from "next/link";
import type { CSSProperties } from "react";
import { CtaPanel } from "@/components/blocks/CtaPanel";
import { OrderReview } from "@/components/demos/OrderReview";
import { ProjectCard } from "@/components/blocks/ProjectCard";
import { serviceIcons } from "@/components/blocks/service-icons";
import { Steps } from "@/components/blocks/Steps";
import { TextLink } from "@/components/ui/Button";
import { stretchedLinkClasses } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { HeadingRow, Section, SectionHeading } from "@/components/ui/Section";
import { projectVisuals } from "@/components/visuals/ProjectVisuals";
import { featuredProjects, projectHref, projectStatusLabel } from "@/content/projects";
import { getService, serviceHref, services, type ServiceSlug } from "@/content/services";
import { cn } from "@/lib/cn";
import { site } from "@/lib/site";

/*
 * Homepage sections (seven-section homepage, Dec 2026): Hero, ServicesSection, FeaturedPrototypes,
 * PilotProcess (with its step track), TechStack, AboutStrip and ClosingInvitation. The Services
 * page also uses PilotProcess. DemoSection, ProblemLinks, ServicesOverview, ServiceGrid,
 * ServiceRows and SampleWorkflows are not rendered at the moment and are kept for later use.
 */

/** Heading spacing to the content: 32px on phones, 40px from 768px, 48px from 1024px. */
const afterHeading = "mt-8 md:mt-10 lg:mt-12";

/** The interactive order review, with its explanation beside it from 1024px. */
export function DemoSection() {
  return (
    <Section labelledBy="demo-title">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:gap-16">
        <div className="flex flex-col gap-6 lg:sticky lg:top-32">
          <SectionHeading
            id="demo-title"
            title="See one daily task handled"
            intro="Cash-on-delivery orders compared with courier payments. Instead of checking every row, your team sees only the orders that need a person, with the reason for each."
          />
          <p>
            <TextLink href={serviceHref("automation")} standalone>
              How Automation works
            </TextLink>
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
    <Section labelledBy="problems-title">
      <SectionHeading id="problems-title" title="Which of these takes your team the most time?" />
      <ul data-reveal="stagger" className={cn(afterHeading, "grid gap-4 lg:grid-cols-3")}>
        {problems.map((p) => (
          <li key={p.title}>
            <Link
              href={serviceHref(p.service)}
              className="card-interactive flex h-full flex-col rounded-card border border-line bg-surface p-5 sm:p-6"
            >
              <span className="text-h3 text-ink">{p.title}</span>
              <span className="mt-2 flex-1 text-muted">{p.text}</span>
              <span className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-4 text-label font-medium text-lavender">
                {getService(p.service)?.title}
                <Icon name="arrow-right" className="shrink-0" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}

/** The five services as flat linked cards. */
export function ServicesOverview({ headingLevel: H = "h3" }: { headingLevel?: "h2" | "h3" }) {
  return (
    <ul data-reveal="stagger" className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {services.map((s) => (
        <li key={s.slug}>
          <article className="card-interactive relative flex h-full flex-col rounded-card border border-line bg-surface p-5 sm:p-6">
            <Icon name={serviceIcons[s.slug]} className="text-muted" />
            <H className="mt-4 text-h3 text-ink">
              <Link href={serviceHref(s.slug)} className={stretchedLinkClasses}>
                {s.title}
              </Link>
            </H>
            <p className="mt-2 flex-1 text-muted">{s.summary}</p>
          </article>
        </li>
      ))}
    </ul>
  );
}

/** The same cards, kept under their older name. */
export function ServiceGrid({ className }: { className?: string }) {
  return (
    <div className={className}>
      <ServicesOverview />
    </div>
  );
}

/**
 * The five services as numbered rows on hairlines (homepage): DM Mono number, name, the company
 * profile's one-sentence summary and an arrow. Name over summary below 1024px. The whole row is
 * the link; on hover the name and arrow turn lavender.
 */
export function ServiceRows({ headingLevel: H = "h3" }: { headingLevel?: "h2" | "h3" }) {
  return (
    <ol data-reveal="stagger" className="border-b border-line">
      {services.map((s, i) => (
        <li key={s.slug} className="group relative border-t border-line">
          <div className="grid grid-cols-[2.5rem_minmax(0,1fr)_auto] gap-x-4 gap-y-2 py-6 lg:min-h-24 lg:grid-cols-[4rem_minmax(0,5fr)_minmax(0,6fr)_auto] lg:items-center lg:gap-x-8 lg:py-6">
            <span aria-hidden="true" className="pt-1 font-mono text-meta text-faint lg:pt-0">
              {String(i + 1).padStart(2, "0")}
            </span>
            <H className="font-display text-xl leading-7 font-medium text-ink transition-colors duration-150 group-hover:text-lavender lg:text-2xl lg:leading-8">
              <Link href={serviceHref(s.slug)} className={stretchedLinkClasses}>
                {s.title}
              </Link>
            </H>
            <p className="col-start-2 text-muted lg:col-start-3 lg:row-start-1">{s.summary}</p>
            <Icon
              name="arrow-right"
              className="col-start-3 row-start-1 mt-1 text-muted transition-colors duration-150 group-hover:text-lavender lg:col-start-4 lg:mt-0"
            />
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Homepage services. "See the five services" in the first screen scrolls here. */
export function ServicesSection() {
  return (
    <Section id="services" labelledBy="services-title" className="scroll-mt-16">
      <HeadingRow
        link={
          <TextLink href="/services" standalone>
            All services
          </TextLink>
        }
      >
        <SectionHeading id="services-title" title="What AIDIS builds" />
      </HeadingRow>
      <ServiceCards className={afterHeading} />
    </Section>
  );
}

/**
 * The five services as flat cards: two wide cards, then three, from 1024px (two columns from
 * 768px, the last one full width). Each names what gets built, taken from the service page, so
 * the homepage shows software capabilities rather than AI concepts. The whole card is the link.
 */
export function ServiceCards({ className }: { className?: string }) {
  return (
    <ul
      data-reveal="stagger"
      className={cn("grid gap-4 md:grid-cols-2 lg:grid-cols-6 lg:gap-6", className)}
    >
      {services.map((s, i) => (
        <li
          key={s.slug}
          className={cn(
            i < 2 ? "lg:col-span-3" : "lg:col-span-2",
            i === 4 && "md:max-lg:col-span-2",
          )}
        >
          <article className="group card-interactive relative flex h-full flex-col rounded-card border border-line bg-surface p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <Icon name={serviceIcons[s.slug]} className="text-muted" />
              <span aria-hidden="true" className="font-mono text-meta text-faint">
                {String(i + 1).padStart(2, "0")}
              </span>
            </div>
            <h3 className="mt-6 text-h3 text-ink transition-colors duration-150 group-hover:text-lavender">
              <Link href={serviceHref(s.slug)} className={stretchedLinkClasses}>
                {s.title}
              </Link>
            </h3>
            <p className="mt-2 flex-1 text-muted">{s.summary}</p>
            <p className="mt-5 border-t border-line pt-4 text-small text-faint">
              <span className="sr-only">What we build: </span>
              {s.provides.map((p) => p.title).join(" · ")}
            </p>
          </article>
        </li>
      ))}
    </ul>
  );
}

/**
 * The three published prototypes, as the homepage's featured cards (the hard offset shadow):
 * what each does and the problem it answers. They are AIDIS prototypes on fictional data and say
 * so; they are never presented as client work.
 */
export function FeaturedPrototypes() {
  return (
    <Section id="work" labelledBy="work-title" className="scroll-mt-16">
      <HeadingRow
        link={
          <TextLink href="/work" standalone>
            All work and research
          </TextLink>
        }
      >
        <SectionHeading
          id="work-title"
          eyebrow="Prototypes"
          title="Working software you can try"
          intro="Three interactive prototypes built by AIDIS. They run in your browser on fictional data, so no client data or results are shown."
        />
      </HeadingRow>
      <ul data-reveal="stagger" className={cn(afterHeading, "grid gap-6 lg:grid-cols-3 lg:gap-8")}>
        {featuredProjects.map((p) => {
          const Visual = projectVisuals[p.slug];
          return (
            <li key={p.slug}>
              <ProjectCard
                featured
                href={`${projectHref(p.slug)}#demo`}
                cta="Try the prototype"
                title={p.title}
                description={
                  <>
                    <p>{p.summary}</p>
                    <p className="mt-4 text-small">
                      <span className="font-medium text-ink">Problem it solves. </span>
                      {p.problem}
                    </p>
                  </>
                }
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

export function SampleWorkflows() {
  return (
    <Section labelledBy="workflows-title">
      <HeadingRow
        link={
          <TextLink href="/work" standalone>
            See all work and research
          </TextLink>
        }
      >
        <SectionHeading
          id="workflows-title"
          title="Try three sample workflows"
          intro="These interactive prototypes use fictional data and run in your browser."
        />
      </HeadingRow>
      <ul data-reveal="stagger" className={cn(afterHeading, "grid gap-6 lg:grid-cols-3")}>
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

export function PilotProcess({
  headingId = "pilot-title",
  track = false,
}: {
  headingId?: string;
  /** Homepage: a three-part progress track over the steps from 768px, filling in order. */
  track?: boolean;
}) {
  return (
    <Section labelledBy={headingId} id="how-we-work" className="scroll-mt-16">
      <HeadingRow
        link={
          <TextLink href="/about" standalone>
            More about how we work
          </TextLink>
        }
      >
        <SectionHeading
          id={headingId}
          title="How a paid pilot works"
          intro="Map the task. Test a small version. Review the result together."
        />
      </HeadingRow>
      {track && (
        <div aria-hidden="true" className={cn(afterHeading, "hidden gap-8 md:grid md:grid-cols-3")}>
          {pilotSteps.map((step, i) => (
            <span key={step.title} className="block h-1.5 overflow-hidden rounded-full bg-ink/10">
              <span
                data-grow="x"
                className={cn(
                  "block h-full rounded-full",
                  ["bg-lavender/40", "bg-lavender/70", "bg-lavender"][i],
                )}
                style={{ "--i": i } as CSSProperties}
              />
            </span>
          ))}
        </div>
      )}
      <Steps className={track ? "mt-8 md:mt-6" : afterHeading} steps={pilotSteps} />
    </Section>
  );
}

/** The company profile's tools, grouped by what they are used for in a build. */
const toolGroups: ReadonlyArray<{
  label: string;
  tools: ReadonlyArray<(typeof site.tools)[number]>;
}> = [
  { label: "Languages and data", tools: ["Python", "SQL"] },
  { label: "Back end and APIs", tools: ["FastAPI", "Flask"] },
  { label: "Websites and web apps", tools: ["Next.js"] },
  { label: "Packaging and delivery", tools: ["Docker"] },
  { label: "Dashboards and reports", tools: ["Power BI"] },
];

/**
 * Technology stack: only the tools in the company profile, as flat keycap tags on hairline rows
 * beside the heading from 1024px. No logos, levels or claims.
 */
export function TechStack() {
  return (
    <Section labelledBy="stack-title">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <SectionHeading
          id="stack-title"
          eyebrow="Technology"
          title="Tools we build with"
          intro="The languages, frameworks and tools AIDIS uses to build and hand over working software."
        />
        <dl data-reveal="stagger" className="border-b border-line">
          {toolGroups.map((g) => (
            <div
              key={g.label}
              className="grid gap-3 border-t border-line py-5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:items-center sm:gap-8"
            >
              <dt className="text-small text-muted">{g.label}</dt>
              <dd className="flex flex-wrap gap-2">
                {g.tools.map((t) => (
                  <span
                    key={t}
                    className="rounded-tag border border-b-2 border-line-strong bg-raised px-2.5 py-1 font-mono text-small text-ink"
                  >
                    {t}
                  </span>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </Section>
  );
}

/** About AIDIS in brief: the company summary and three facts from the profile, then the link. */
export function AboutStrip() {
  const facts = [
    { term: "Based in", detail: site.location },
    { term: "Works with", detail: "Startups, online retailers and growing businesses" },
    { term: "Starts with", detail: "A paid pilot on one workflow" },
  ];
  return (
    <Section labelledBy="about-strip-title">
      <div className="grid gap-8 rounded-panel border border-line bg-surface p-6 sm:p-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16 lg:p-12">
        <div className="flex flex-col items-start gap-4">
          <SectionHeading
            id="about-strip-title"
            eyebrow="About AIDIS"
            title="Software built around the way your team works"
            intro={site.summary}
          />
          <TextLink href="/about" standalone>
            More about AIDIS
          </TextLink>
        </div>
        <dl className="self-center border-b border-line">
          {facts.map((f) => (
            <div key={f.term} className="grid gap-1 border-t border-line py-4">
              <dt className="text-small text-muted">{f.term}</dt>
              <dd className="text-ink">{f.detail}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Section>
  );
}

/**
 * Closing call to action. Pages pass their own copy so the same words don't repeat site-wide;
 * the defaults are the homepage's, shown as the full-width deep purple band.
 */
export function ClosingInvitation({
  title = "What task takes your team the most time?",
  text = "Send a brief description and one example of the result you need.",
  action = { href: "/contact", label: "Tell us about one task" },
  variant = "band",
}: {
  title?: string;
  text?: string;
  action?: { href: string; label: string };
  variant?: "band" | "panel" | "row";
  /** Accepted for older callers. */
  afterLightSection?: boolean;
} = {}) {
  return (
    <CtaPanel
      id="invite-title"
      variant={variant}
      title={title}
      text={<p>{text}</p>}
      action={action}
    />
  );
}
