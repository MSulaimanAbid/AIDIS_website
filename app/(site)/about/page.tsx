import type { Metadata } from "next";
import Link from "next/link";
import { Fragment } from "react";
import { pageMetadata } from "@/lib/metadata";
import { FeatureGrid } from "@/components/blocks/FeatureGrid";
import { CtaPanel } from "@/components/blocks/CtaPanel";
import { HeaderActions, PageHeader } from "@/components/sections/PageHeader";
import { ButtonLink, TextLink } from "@/components/ui/Button";
import { Section, SectionHeading } from "@/components/ui/Section";
import { serviceHref, services } from "@/content/services";
import { primaryAction, site } from "@/lib/site";
import { PageTransition } from "@/components/motion/PageTransition";

export const metadata: Metadata = pageMetadata({
  title: "About AIDIS",
  description: site.summary,
  path: "/about",
});

/** Heading spacing to the content: 32px on phones, 40px from 768px, 48px from 1024px. */
const afterHeading = "mt-8 md:mt-10 lg:mt-12";

/**
 * Approved company facts only (location, services, tools), as a definition list on hairlines: the
 * term on the left from 768px, the fact beside it.
 */
function StudioFacts() {
  const row =
    "grid gap-2 border-t border-line py-6 md:grid-cols-[12rem_minmax(0,1fr)] md:gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,9fr)]";
  const term = "text-small text-muted md:pt-0.5";
  return (
    <dl data-reveal="stagger" className={afterHeading}>
      <div className={row}>
        <dt className={term}>Based in</dt>
        <dd className="text-body-lg text-ink">{site.location}</dd>
      </div>
      <div className={row}>
        <dt className={term}>Services</dt>
        <dd className="text-body-lg text-ink">
          {/* Lines break between names, never inside one. */}
          {services.map((s, i) => (
            <Fragment key={s.slug}>
              <span className="whitespace-nowrap">
                <Link
                  href={serviceHref(s.slug)}
                  className="underline decoration-line-strong decoration-1 underline-offset-4 transition-colors duration-150 hover:text-lavender hover:decoration-lavender/40"
                >
                  {s.title}
                </Link>
                {i < services.length - 1 && ","}
              </span>{" "}
            </Fragment>
          ))}
        </dd>
      </div>
      <div className={`${row} border-b`}>
        <dt className={term}>Development tools</dt>
        <dd className="font-mono text-body text-ink">
          {/* "Python / FastAPI / …": a line breaks after a slash, never before one. */}
          {site.tools.map((tool, i) => (
            <Fragment key={tool}>
              <span className="whitespace-nowrap">
                {tool}
                {i < site.tools.length - 1 && " /"}
              </span>{" "}
            </Fragment>
          ))}
        </dd>
      </div>
    </dl>
  );
}

/** Three working principles, drawn from the company profile's paid-pilot steps and deliverables. */
const principles = [
  {
    title: "One workflow first",
    text: "We start with a task your team already runs, not a long list of features.",
  },
  {
    title: "A test agreed up front",
    text: "Before building, we agree on a sample input and a test that shows whether the result is correct.",
  },
  {
    title: "Scope in writing, files handed over",
    text: "Fee, timeline and exclusions are set before development; you receive the source files and instructions.",
  },
] as const;

/** The three audiences named in the company profile, each with the part of the summary it fits. */
const audiences = [
  {
    title: "Startups",
    text: "Software built around the way your team works, one workflow at a time.",
  },
  {
    title: "Online retailers",
    text: "Orders, courier payments, stock and sales reports — the daily work behind an online store.",
  },
  {
    title: "Growing businesses",
    text: "Simplify daily operations and make sense of data that is spread across tools.",
  },
] as const;

// Team details are intentionally omitted until the founder approves them (roadmap Phase 0).
// Structure: the type-led "AIDIS" and the summary · studio facts · who we help · how we work ·
// a closing panel. Left-aligned throughout; no illustration (the page is about the studio).
export default function AboutPage() {
  return (
    <PageTransition>
      <PageHeader
        title={site.name}
        titleSize="wordmark"
        intro={
          // The full name opens the description instead of the heading (Dec 2026 request).
          <p className="max-w-[60ch]">
            {site.name} — {site.fullName}
            {site.summary.replace(/^AIDIS/, "")}
          </p>
        }
      >
        <HeaderActions>
          <ButtonLink href={primaryAction.href} variant="primary" size="lg">
            {primaryAction.label}
          </ButtonLink>
          <TextLink href="#approach-title" standalone>
            How we work
          </TextLink>
        </HeaderActions>
      </PageHeader>

      <Section labelledBy="facts-title">
        <SectionHeading id="facts-title" title="What the studio builds" />
        <StudioFacts />
      </Section>

      <Section labelledBy="who-title">
        <SectionHeading
          id="who-title"
          eyebrow="Who we help"
          title="Teams that want less manual work and clearer numbers"
        />
        <FeatureGrid className={afterHeading} items={audiences} />
      </Section>

      <Section labelledBy="approach-title">
        <div className="grid gap-8 md:gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:gap-16">
          {/* From 1024px the heading stays in view while the principles scroll past it. */}
          <div className="flex flex-col items-start gap-4 lg:sticky lg:top-24">
            <SectionHeading
              id="approach-title"
              eyebrow="How we work"
              title="Map the task. Test a small version. Review the result together."
            />
            <TextLink href="/services#how-we-work" standalone>
              How a paid pilot works
            </TextLink>
          </div>
          <ol data-reveal="stagger" className="border-b border-line">
            {principles.map((p, i) => (
              <li
                key={p.title}
                className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 border-t border-line py-6 md:py-8"
              >
                <span aria-hidden="true" className="pt-1 font-mono text-meta text-faint">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3 className="text-h3 text-ink">{p.title}</h3>
                  <p className="mt-2 measure text-muted">{p.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </Section>

      {/* Phones only (mobile brief, client decision): the first screen's action is far up there.
          From 768px the page ends on "How we work", as before. */}
      <div className="md:hidden">
        <CtaPanel
          id="about-cta-title"
          variant="panel"
          title="Start with one workflow"
          text={<p>Send a brief description of the task and one example of the result you need.</p>}
          action={primaryAction}
        />
      </div>
    </PageTransition>
  );
}
