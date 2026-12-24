import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { InquiryFormWithParams } from "@/components/forms/InquiryFormWithParams";
import { Stage } from "@/components/layout/Stage";
import { textLinkClasses } from "@/components/ui/Button";
import { PrivacyNote } from "@/components/forms/PrivacyNote";
import { Window } from "@/components/ui/Window";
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
 * "What happens next": pixel squares 01–03 on hairlines, the same language as the site's numbered
 * steps: in the first screen beside the introduction from 1024px, after the form below that.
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
            <span className="inline-flex size-9 items-center justify-center border-2 border-outline bg-lavender-fill pixel text-pixel text-lavender-ink shadow-px-sm">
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

/** Email and location, in the first screen under the introduction. */
function ContactDetails() {
  return (
    <ul className="flex w-full flex-col gap-1 text-body">
      <li className="flex items-center gap-3">
        <Icon name="mail" className="size-4.5 shrink-0 text-muted" />
        <a
          href={`mailto:${site.email}`}
          className={cn(
            textLinkClasses(),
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

/** The brief form in a cream retro window, in its own section under the first screen. */
function BriefCard() {
  return (
    <Window label="New_project.exe" className="shadow-px-lg" bodyClassName="p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="brief-title" className="text-h3 text-ink">
          Project brief
        </h2>
        <p className="text-small text-muted">All fields are required unless marked optional.</p>
      </div>
      <div className="mt-6">
        <InquiryFormWithParams submitNote={<PrivacyNote />} />
      </div>
    </Window>
  );
}

/*
 * First screen (kept to one screen, 24 Dec 2026): the headline, introduction and contact details,
 * with "What happens next" beside them from 1024px. The brief form follows directly in its own
 * section, so it starts on the first screen on phones and right below the fold on desktop. Below
 * 1024px the steps follow the form.
 */
export default function ContactPage() {
  return (
    <PageTransition>
      <Stage labelledBy="page-title" tone="deep">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:items-center xl:gap-16">
          <div className="stage-stagger flex min-w-0 flex-col items-start gap-5 md:gap-6">
            <h1 id="page-title" className="text-h1 text-ink">
              Tell us about one task you’d like to improve
            </h1>
            <p className="measure text-lead text-muted">
              Send a brief description and one example of the result you need.
            </p>
            <ContactDetails />
          </div>
          <div className="hidden min-w-0 animate-rise [animation-delay:120ms] lg:block">
            <NextSteps id="next-steps-title" />
          </div>
        </div>
      </Stage>
      <Section id="brief" labelledBy="brief-title" className="scroll-mt-16">
        <div className="mx-auto max-w-3xl">
          <BriefCard />
        </div>
      </Section>
      <Section className="lg:hidden">
        <div className="flex max-w-xl flex-col gap-6">
          <NextSteps id="next-steps-title-mobile" />
        </div>
      </Section>
    </PageTransition>
  );
}
