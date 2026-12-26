/**
 * @file The Contact page ("/contact").
 *
 * What it does: shows the envelope pixel hero, the service cards that each open a short brief
 * form, what happens after a brief is sent, and the email address and location.
 *
 * Why it exists: it is where visitors start a project inquiry, by form or by email.
 */
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { ServiceBriefs } from "@/components/forms/ServiceBriefs";
import { PixelHero } from "@/components/sections/PixelHero";
import { ContactArt } from "@/components/visuals/pixel/PixelArt";
import { textLinkClasses } from "@/components/ui/Button";
import { PrivacyNote } from "@/components/forms/PrivacyNote";
import { EmailText } from "@/components/ui/EmailText";
import { Icon } from "@/components/ui/Icon";
import { Section, SectionHeading } from "@/components/ui/Section";
import { site } from "@/lib/site";
import { cn } from "@/lib/cn";
import { PageTransition } from "@/components/motion/PageTransition";
import { nextSteps } from "@/content/next-steps";
import { faq } from "@/content/faq";

/** Page title, description and canonical path for search engines and share cards. */
export const metadata: Metadata = pageMetadata({
  title: "Discuss a project",
  description:
    "Tell AIDIS about one task you'd like to improve. Send a brief description and one example of the result you need.",
  path: "/contact",
});

/**
 * Lists the three steps after a brief is sent.
 *
 * Input: `id`, the id given to the heading so the section can be labelled by it.
 * Output: a section with the "What happens next" heading and a numbered list of steps.
 *
 * Why: sets expectations before the visitor writes. Shown as pixel squares 01–03 on hairlines,
 * the same language as the site's numbered steps, under the service cards.
 */
function NextSteps({ id }: { id: string }) {
  return (
    <section aria-labelledby={id} className="w-full">
      <h2 id={id} className="text-h3 text-ink">
        What happens next
      </h2>
      <ol className="mt-4 border-b border-line">
        {nextSteps.map((step, i) => (
          <li
            key={step.title}
            className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 border-t border-line py-4"
          >
            <span
              // Screen readers hear "Step 01"; sighted visitors see just the number.
              className="inline-flex size-9 items-center justify-center border-2 border-outline bg-lavender-fill pixel text-pixel text-lavender-ink shadow-px-sm"
            >
              <span className="sr-only">Step </span>
              {String(i + 1).padStart(2, "0")}
            </span>
            <p>
              <span className="block font-medium text-ink">{step.title}</span>
              <span className="block text-muted">{step.text}</span>
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}

/**
 * Shows the studio's email link and location.
 *
 * Input: none (reads `site`).
 * Output: a list with a mailto link and the location.
 *
 * Why: gives visitors who prefer email a direct route, beside "What happens next".
 */
function ContactDetails() {
  return (
    <ul className="flex w-full flex-col gap-1 text-body">
      <li className="flex items-center gap-3">
        <Icon name="mail" className="size-4.5 shrink-0 text-muted" />
        <a
          href={`mailto:${site.email}`}
          className={cn(
            textLinkClasses(),
            // At least 44px tall for touch; long addresses may wrap anywhere instead of overflowing.
            "inline-flex min-h-11 min-w-0 items-center [overflow-wrap:anywhere]",
          )}
        >
          <EmailText email={site.email} />
        </a>
      </li>
      <li className="flex min-h-11 items-center gap-3 text-muted">
        <Icon name="map-pin" className="size-4.5 shrink-0" />
        Based in {site.location}
      </li>
    </ul>
  );
}

/** Typed one at a time in the hero; the first is the page's h1. Copy from the page and profile. */
const contactSentences = [
  "Tell us about one task you’d like to improve.",
  "Share one example of the result you need.",
  "We reply by email with questions or a scope.",
  "Start small: a paid pilot on one workflow.",
] as const;

/**
 * The frequently asked questions, as expandable rows.
 *
 * Input: none (reads content/faq.ts).
 * Output: a section with the "Questions" heading and one <details> row per question.
 *
 * Why: answers common questions before a visitor writes, using only facts the site already
 * states. Native <details> rows open with a click, Enter or Space and work without JavaScript.
 */
function Faq() {
  return (
    <section aria-labelledby="faq-title" className="mt-16 w-full max-w-[48rem]">
      <h2 id="faq-title" className="text-h3 text-ink">
        Questions
      </h2>
      <div className="mt-4 border-b border-line">
        {faq.map((item) => (
          <details key={item.question} className="group border-t border-line py-4">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-medium text-ink [&::-webkit-details-marker]:hidden">
              {item.question}
              {/* A pixel plus that turns into a minus when the row is open. */}
              <span aria-hidden="true" className="pixel text-pixel text-lavender">
                <span className="group-open:hidden">+</span>
                <span className="hidden group-open:inline">−</span>
              </span>
            </summary>
            <p className="mt-2 text-muted">{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

/**
 * Renders the Contact page.
 *
 * Input: none.
 * Output: the hero, the brief cards, the next steps and the contact details inside a
 * PageTransition.
 *
 * Why: Next.js renders this default export for "/contact". First screen (26 Dec 2026): the
 * same full-screen pixel hero as Home, About, Services and Work, with an open envelope in the
 * middle, the typed sentences lower left and the two actions lower right. Below it the service
 * contact cards (each opens its own brief in a popup), then "What happens next" and the contact
 * details.
 */
export default function ContactPage() {
  return (
    <PageTransition>
      <PixelHero
        page="/contact"
        labelledBy="page-title"
        tone="deep"
        eyebrow="Project inquiry"
        sentences={contactSentences}
        footnote={`Based in ${site.location} · We reply by email`}
        primary={{ href: "#brief", label: "Write your brief", magnetic: true }}
        secondary={{ href: `mailto:${site.email}`, label: "Email us" }}
        art={<ContactArt />}
      />
      <Section id="brief" labelledBy="start-title" className="section-anchor">
        <SectionHeading
          id="start-title"
          eyebrow="Start your brief"
          title="Choose the service closest to your task"
          intro="Each card opens a short brief for that service. Not sure? Pick the last card."
        />
        <div className="mt-10">
          <ServiceBriefs submitNote={<PrivacyNote />} />
        </div>
        {/* Without JavaScript the brief is not a popup: the form shows here under the cards. */}
        <noscript>
          <style>{`#brief-form{display:block;position:static;inset:auto;width:auto;max-width:48rem;max-height:none;margin:3rem 0 0;padding:0;overflow:visible}`}</style>
        </noscript>
        <div className="mt-16 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-2 xl:gap-16">
          <NextSteps id="next-steps-title" />
          <div className="flex flex-col gap-4">
            <h2 className="text-h3 text-ink">Prefer email?</h2>
            <ContactDetails />
          </div>
        </div>
        <Faq />
      </Section>
    </PageTransition>
  );
}
