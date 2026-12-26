/**
 * @file The About page ("/about").
 *
 * What it does: shows a pixel-art hero with typed sentences, then the five services, who AIDIS
 * helps, its working approach, the technology it uses and a closing call to action.
 *
 * Why it exists: it explains who AIDIS is and how it works, using only approved company-profile
 * facts.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata } from "@/lib/metadata";
import { FeatureGrid } from "@/components/blocks/FeatureGrid";
import { CtaPanel } from "@/components/blocks/CtaPanel";
import { PixelHero } from "@/components/sections/PixelHero";
import { AboutArt } from "@/components/visuals/pixel/PixelArt";
import { TextLink } from "@/components/ui/Button";
import { Section, SectionHeading } from "@/components/ui/Section";
import { serviceIcons } from "@/components/blocks/service-icons";
import { DevKeyboard } from "@/components/sections/StudioSections";
import { CardAction, stretchedLinkClasses } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { CardRail } from "@/components/ui/CardRail";
import { CardBar } from "@/components/ui/Window";
import { serviceHref, services } from "@/content/services";
import { primaryAction, site } from "@/lib/site";
import { PageTransition } from "@/components/motion/PageTransition";

/** Page title, description and canonical path for search engines and share cards. */
export const metadata: Metadata = pageMetadata({
  title: "About AIDIS",
  description: site.summary,
  path: "/about",
});

/** Typed one at a time in the first screen (Dec 2026 hero brief). */
const aboutSentences = [
  "We turn complex problems into practical solutions.",
  "We build software around real business needs.",
  "We believe useful technology should feel simple.",
] as const;

/** Heading spacing to the content: 32px on phones, 40px from 768px, 48px from 1024px. */
const afterHeading = "mt-8 md:mt-10 lg:mt-12";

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

/**
 * Shows what AIDIS does as a row of service cards.
 *
 * Input: none (reads `services` from content/services).
 * Output: a CardRail with one card per service: icon, title link, summary, the "What we build"
 * items and a "Learn more" cue.
 *
 * Why: lists the five approved services, each with its company-profile summary and the things
 * we build for it (the service pages' "What we build" items), as equal cream cards in one
 * horizontal row that scrolls and snaps (CardRail).
 */
function Capabilities() {
  return (
    <CardRail label="AIDIS services" className={afterHeading}>
      {services.map((s) => (
        <li key={s.slug}>
          <article className="window card-interactive relative flex h-full flex-col on-cream">
            <CardBar />
            <div className="flex flex-1 flex-col p-6 sm:p-7">
              <span
                aria-hidden="true"
                className="flex size-11 shrink-0 items-center justify-center border-2 border-outline bg-cream-ink text-cream"
              >
                <Icon name={serviceIcons[s.slug]} className="size-5" />
              </span>
              <h3 className="mt-5 text-h3 text-ink">
                <Link
                  // The stretched link makes the whole card clickable.
                  href={serviceHref(s.slug)}
                  className={stretchedLinkClasses}
                >
                  {s.title}
                </Link>
              </h3>
              <p className="mt-3 text-small text-muted">{s.summary}</p>
              <ul className="mt-5 flex flex-1 flex-col gap-2 border-t-2 border-dashed border-line-strong pt-5 text-small text-ink">
                {s.provides.map((p) => (
                  <li key={p.title} className="flex items-start gap-2.5">
                    <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 bg-titlebar" />
                    {p.title}
                  </li>
                ))}
              </ul>
              <CardAction className="mt-6">Learn more</CardAction>
            </div>
          </article>
        </li>
      ))}
    </CardRail>
  );
}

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

/**
 * Renders the About page.
 *
 * Input: none.
 * Output: the hero and the About sections inside a PageTransition.
 *
 * Why: Next.js renders this default export for "/about". Team details are intentionally
 * omitted until the founder approves them (roadmap Phase 0). Structure (refined 24 Dec 2026):
 * the type-led "AIDIS", the summary and the studio card · what AIDIS does (the five services in
 * a scrolling row) · who we help · our approach · technology · a closing panel. The studio-facts
 * list and the process timeline (kept on the homepage) were removed.
 */
export default function AboutPage() {
  return (
    <PageTransition>
      <PixelHero
        page="/about"
        labelledBy="page-title"
        tone="deep"
        eyebrow="About AIDIS"
        sentences={aboutSentences}
        footnote={`${site.fullName} · ${site.location}`}
        primary={{ href: "#approach", label: "Explore our approach" }}
        secondary={{ href: "/services", label: "What we do" }}
        art={<AboutArt />}
      />

      <Section labelledBy="capabilities-title">
        <SectionHeading
          id="capabilities-title"
          eyebrow="What AIDIS does"
          title="Software and AI capabilities"
          intro="Five services, each started on one workflow your team already runs."
        />
        <Capabilities />
      </Section>

      <Section tone="deep" labelledBy="who-title">
        <SectionHeading
          id="who-title"
          eyebrow="Who we help"
          title="Teams that want less manual work and clearer numbers"
        />
        <FeatureGrid className={afterHeading} items={audiences} />
      </Section>

      <Section id="approach" labelledBy="approach-title" className="section-anchor">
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
                <span
                  // Step number shown as two digits: 01, 02, 03.

                  aria-hidden="true"
                  className="inline-flex size-9 items-center justify-center border-2 border-outline bg-lavender-fill pixel text-pixel text-lavender-ink shadow-px-sm"
                >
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

      <Section tone="deep" labelledBy="stack-title">
        <SectionHeading
          id="stack-title"
          eyebrow="Technology"
          title="The tools we build with"
          intro="The languages, frameworks and tools in the company profile."
        />
        <DevKeyboard className={afterHeading} />
      </Section>

      <CtaPanel
        id="about-cta-title"
        variant="panel"
        title="Start with one workflow"
        text={<p>Send a brief description of the task and one example of the result you need.</p>}
        action={primaryAction}
      />
    </PageTransition>
  );
}
