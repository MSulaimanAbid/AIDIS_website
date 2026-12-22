import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { InquiryFormWithParams } from "@/components/forms/InquiryFormWithParams";
import { PageHeader } from "@/components/sections/PageHeader";
import { buttonClasses, TextLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Section } from "@/components/ui/Section";
import { site } from "@/lib/site";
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

/** Numbered "what happens next" list: small label beside the form, full heading below it on phones. */
function NextSteps({ id, onDeep }: { id: string; onDeep: boolean }) {
  return (
    <section aria-labelledby={id} className="w-full">
      <h2
        id={id}
        className={
          onDeep
            ? "text-xs leading-4 font-semibold tracking-[0.08em] text-on-night-muted uppercase"
            : "text-subtitle font-medium text-white"
        }
      >
        What happens next
      </h2>
      <ol className="mt-4 flex flex-col gap-3">
        {nextSteps.map((step, i) => (
          <li key={step.title} className="flex gap-3.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-full border border-lavender/25 bg-lavender/10 text-sm font-semibold text-lavender">
              {i + 1}
            </span>
            <span className="text-label">
              <span className="font-semibold text-white">{step.title}</span>
              <span
                className={
                  onDeep ? "block text-on-night-muted lg:max-xl:hidden" : "block text-muted"
                }
              >
                {step.text}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Email and location, beside the form. */
function OtherWays() {
  return (
    <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
      <a href={`mailto:${site.email}`} className={buttonClasses("secondary", "md")}>
        <Icon name="mail" className="size-4" />
        Email AIDIS
      </a>
      <p className="flex items-center gap-2 text-sm leading-5 text-muted">
        <Icon name="map-pin" className="size-4 shrink-0" />
        Based in {site.location}
      </p>
    </div>
  );
}

/**
 * Referenced by the form (aria-describedby); sits beside the send button. The "don't send
 * passwords…" advice lives in the message field's own hint, so it isn't repeated here.
 */
function PrivacyNote() {
  return (
    <p id="form-privacy-note" className="flex gap-2 text-sm leading-5 text-muted">
      <Icon name="shield" className="mt-0.5 size-4 shrink-0 text-lavender" />
      <span>
        We use your details only to reply about your project. Read our{" "}
        <TextLink href="/privacy">privacy information</TextLink>.
      </span>
    </p>
  );
}

/** The brief form in a panel: the right-hand half of the first screen on desktop. */
function BriefCard() {
  return (
    <div className="rounded-panel border border-line bg-surface/90 p-6 text-ink shadow-raised backdrop-blur-xl md:p-8 lg:p-7">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-subtitle font-medium text-white">Project brief</h2>
        <p className="text-sm leading-5 text-muted">
          All fields are required unless marked optional.
        </p>
      </div>
      <div className="mt-5">
        <InquiryFormWithParams submitNote={<PrivacyNote />} />
      </div>
    </div>
  );
}

export default function ContactPage() {
  return (
    <PageTransition>
      <PageHeader
        eyebrow="Contact"
        title="Tell us about one task you’d like to improve"
        intro={<p>Send a brief description and one example of the result you need.</p>}
        visual={<BriefCard />}
        visualWidth="lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1fr)]"
        compact
        alignTop
      >
        {/* From 1024px the steps sit beside the form; on smaller screens they follow it. */}
        <div className="hidden w-full flex-col gap-5 lg:flex">
          <NextSteps id="next-steps-title" onDeep />
          <OtherWays />
        </div>
      </PageHeader>
      <Section tone="tinted" className="lg:hidden">
        <div className="flex flex-col gap-8">
          <NextSteps id="next-steps-title-mobile" onDeep={false} />
          <OtherWays />
        </div>
      </Section>
    </PageTransition>
  );
}
