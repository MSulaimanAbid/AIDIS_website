import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { InquiryFormWithParams } from "@/components/forms/InquiryFormWithParams";
import { Stage } from "@/components/layout/Stage";
import { TextLink, textLinkClasses } from "@/components/ui/Button";
import { EmailText } from "@/components/ui/EmailText";
import { Icon } from "@/components/ui/Icon";
import { Section } from "@/components/ui/Section";
import { site } from "@/lib/site";
import { cn } from "@/lib/cn";
import { PageTransition } from "@/components/motion/PageTransition";

export const metadata: Metadata = pageMetadata({
  title: "Discuss a project",
  description:
    "Tell AIDIS about one task you'd like to improve. Send a brief description and one example of the result you need.",
  path: "/contact",
});

/** What happens after a brief is sent; the last step is the profile's "Agree on scope". */
const nextSteps = [
  {
    title: "Send your brief",
    text: "One task your team runs and an example of the result you need.",
  },
  {
    title: "We reply by email",
    text: "With any questions, or a suggested scope for a small first version.",
  },
  {
    title: "Agree a paid pilot",
    text: "Fee, timeline, access requirements and exclusions are set before development begins.",
  },
] as const;

/**
 * "What happens next": DM Mono 01–03 on hairlines, the same language as the site's numbered steps,
 * at a size that fits the column beside the form (from 1024px) or below it (smaller screens).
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
            <span className="pt-0.5 font-mono text-meta text-faint">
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

/** Email and location, beside the form (or below it on smaller screens). */
function ContactDetails() {
  return (
    <ul className="flex w-full flex-col gap-1 text-body">
      <li className="flex items-center gap-3">
        <Icon name="mail" className="size-4.5 shrink-0 text-muted" />
        <a
          href={`mailto:${site.email}`}
          className={cn(textLinkClasses(true), "min-w-0 [overflow-wrap:anywhere]")}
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

/**
 * Referenced by the form (aria-describedby); sits beside the send button. The "don't send
 * passwords…" advice lives in the message field's own hint, so it isn't repeated here.
 */
function PrivacyNote() {
  return (
    <p id="form-privacy-note" className="text-small text-muted">
      We use your details only to reply about your project. Read our{" "}
      <TextLink href="/privacy">privacy information</TextLink>.
    </p>
  );
}

/**
 * The brief form on a flat card: the right-hand column of the first screen from 1024px. The focus
 * ring's inner gap takes the card's surface colour.
 */
function BriefCard() {
  return (
    <div className="rounded-card border border-line bg-surface p-5 [--focus-gap:var(--color-surface)] sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-h3 text-ink">Project brief</h2>
        <p className="text-small text-muted">All fields are required unless marked optional.</p>
      </div>
      <div className="mt-6">
        <InquiryFormWithParams submitNote={<PrivacyNote />} />
      </div>
    </div>
  );
}

/*
 * First screen: the headline, introduction, next steps and contact details on the left and the
 * form on the right (5/7 from 1024px). Below 1024px the form follows the introduction and the
 * steps and details follow the form.
 */
export default function ContactPage() {
  return (
    <PageTransition>
      <Stage labelledBy="page-title">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-10 md:gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start xl:gap-16">
          <div className="min-w-0">
            <div className="stage-stagger flex flex-col items-start gap-6">
              <h1 id="page-title" className="text-h1 text-ink">
                Tell us about one task you’d like to improve
              </h1>
              <p className="measure text-lead text-muted">
                Send a brief description and one example of the result you need.
              </p>
            </div>
            {/* The entrance sits on a wrapper that is never display:none, so it does not replay
                when the steps appear at 1024px. */}
            <div className="animate-rise [animation-delay:180ms]">
              <div className="hidden flex-col gap-6 pt-10 lg:flex">
                <NextSteps id="next-steps-title" />
                <ContactDetails />
              </div>
            </div>
          </div>
          <div className="min-w-0 animate-rise [animation-delay:120ms]">
            <BriefCard />
          </div>
        </div>
      </Stage>
      <Section className="lg:hidden">
        <div className="flex max-w-xl flex-col gap-6">
          <NextSteps id="next-steps-title-mobile" />
          <ContactDetails />
        </div>
      </Section>
    </PageTransition>
  );
}
