import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { FeatureGrid } from "@/components/blocks/FeatureGrid";
import { serviceIcons } from "@/components/blocks/service-icons";
import { CtaPanel } from "@/components/blocks/CtaPanel";
import { PageHeader } from "@/components/sections/PageHeader";
import { HeroVisual } from "@/components/visuals/HeroVisual";
import { ButtonLink, TextLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Section, SectionHeading } from "@/components/ui/Section";
import { services } from "@/content/services";
import { primaryAction, site } from "@/lib/site";
import { PageTransition } from "@/components/motion/PageTransition";

export const metadata: Metadata = pageMetadata({
  title: "About AIDIS",
  description: site.summary,
  path: "/about",
});

/**
 * Approved company facts only (location, services, tools). Moved out of the first screen into
 * its own section below it (Dec 2026 hero update); the three facts sit side by side from 1024px.
 */
function StudioFacts() {
  const row =
    "grid content-start gap-3 border-t border-white/10 py-5 first:border-t-0 first:pt-0 last:pb-0 lg:border-t-0 lg:border-l lg:py-0 lg:pl-8 lg:first:border-l-0 lg:first:pl-0";
  const term = "text-xs leading-4 font-semibold tracking-[0.08em] text-on-night-muted uppercase";
  return (
    <div className="rounded-panel border border-line bg-surface/60 p-5 sm:p-6 md:p-8">
      <dl className="grid lg:grid-cols-[minmax(0,0.6fr)_minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-8">
        <div className={row}>
          <dt className={term}>Based in</dt>
          <dd className="flex items-center gap-2 font-semibold text-white">
            <Icon name="map-pin" className="size-4 text-lavender" />
            {site.location}
          </dd>
        </div>
        <div className={row}>
          <dt className={term}>Services</dt>
          <dd>
            <ul className="flex flex-wrap gap-2">
              {services.map((s) => (
                <li
                  key={s.slug}
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary/25 px-3 py-1 text-sm leading-5 font-medium whitespace-nowrap text-lavender max-[22.5rem]:px-2.5 max-[22.5rem]:text-xs"
                >
                  <Icon name={serviceIcons[s.slug]} className="size-3.5" />
                  {s.title}
                </li>
              ))}
            </ul>
          </dd>
        </div>
        <div className={row}>
          <dt className={term}>Development tools</dt>
          <dd>
            <ul className="flex flex-wrap gap-2">
              {site.tools.map((tool) => (
                <li
                  key={tool}
                  className="rounded-full border border-white/12 px-3 py-1 text-sm leading-5 font-medium text-white"
                >
                  {tool}
                </li>
              ))}
            </ul>
          </dd>
        </div>
      </dl>
    </div>
  );
}

/** Three working principles, drawn from the company profile's paid-pilot steps and deliverables. */
const principles = [
  {
    icon: "target",
    title: "One workflow first",
    text: "We start with a task your team already runs, not a long list of features.",
  },
  {
    icon: "check",
    title: "A test agreed up front",
    text: "Before building, we agree on a sample input and a test that shows whether the result is correct.",
  },
  {
    icon: "shield",
    title: "Scope in writing, files handed over",
    text: "Fee, timeline and exclusions are set before development; you receive the source files and instructions.",
  },
] as const;

/** The three audiences named in the company profile, each with the part of the summary it fits. */
const audiences = [
  {
    icon: "sparkles",
    title: "Startups",
    text: "Software built around the way your team works, one workflow at a time.",
  },
  {
    icon: "devices",
    title: "Online retailers",
    text: "Orders, courier payments, stock and sales reports — the daily work behind an online store.",
  },
  {
    icon: "chart",
    title: "Growing businesses",
    text: "Simplify daily operations and make sense of data that is spread across tools.",
  },
] as const;

// Team details are intentionally omitted until the founder approves them (roadmap Phase 0).
// Structure: centred introduction · studio facts · who we help · how we work. One call to
// action, in the first screen. Phones only (mobile brief, Dec 2026): the homepage's horizon arc
// under the introduction, and a closing contact panel; from 768px About is unchanged.
export default function AboutPage() {
  return (
    <PageTransition>
      <PageHeader
        centered
        arc
        arcContent={<HeroVisual />}
        stageClassName="about-stage [--arc-rise:6rem]"
        title={site.name}
        // One short word: shown larger than other page titles so it holds the screen above the
        // wider description.
        titleSize="text-[5rem] leading-none tracking-[-0.045em] sm:text-[6.5rem] md:text-[8rem] lg:text-[9rem] xl:text-[10.5rem]"
        intro={
          // The full name opens the description instead of the heading (Dec 2026 request).
          <p>
            {site.name} — {site.fullName}
            {site.summary.replace(/^AIDIS/, "")}
          </p>
        }
      >
        <div className="flex w-full flex-col gap-3 pt-2 sm:w-auto sm:flex-row sm:gap-4">
          <ButtonLink href={primaryAction.href} variant="primary" size="lg">
            {primaryAction.label}
          </ButtonLink>
          <ButtonLink href="#approach-title" variant="secondary" size="lg">
            How we work
          </ButtonLink>
        </div>
      </PageHeader>

      <Section labelledBy="facts-title">
        <SectionHeading id="facts-title" title="What the studio builds" />
        <div className="mt-10 md:mt-12">
          <StudioFacts />
        </div>
      </Section>

      <Section labelledBy="who-title">
        <SectionHeading
          id="who-title"
          eyebrow="Who we help"
          title="Teams that want less manual work and clearer numbers"
        />
        <FeatureGrid className="mt-10 md:mt-14" items={audiences} />
      </Section>

      <Section labelledBy="approach-title" className="scroll-mt-16">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionHeading
            id="approach-title"
            eyebrow="How we work"
            title="Map the task. Test a small version. Review the result together."
          />
          <p className="shrink-0 md:pb-1">
            <TextLink href="/services#how-we-work">How a paid pilot works</TextLink>
          </p>
        </div>
        <FeatureGrid className="mt-10 md:mt-14" items={principles} />
      </Section>

      <div className="md:hidden">
        <CtaPanel
          id="about-cta-title"
          title="Start with one workflow"
          text={<p>Send a brief description of the task and one example of the result you need.</p>}
          action={primaryAction}
          afterLightSection
        />
      </div>
    </PageTransition>
  );
}
