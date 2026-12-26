/**
 * @file The Thank-you page ("/thank-you"), shown after a project brief is confirmed as saved.
 *
 * What it does: confirms the brief was received, shows its reference (from `?ref=`), and lists
 * what happens next, with links back into the site.
 *
 * Why it exists: a dedicated confirmation address after a successful send (pre-launch audit).
 * The contact form (with JavaScript) only comes here once the server has confirmed the save, so
 * a failure never lands here; without JavaScript the confirmation is shown on the Contact page
 * instead, because the reference here is request-time data that only JavaScript can reveal. It is noindex and left out of the sitemap. A visit without a valid reference does
 * not claim anything was received; it offers to start a brief instead.
 */
import type { Metadata } from "next";
import { Suspense } from "react";
import { PageTransition } from "@/components/motion/PageTransition";
import { PageHeader } from "@/components/sections/PageHeader";
import { Alert } from "@/components/ui/Alert";
import { ButtonLink, TextLink } from "@/components/ui/Button";
import { Section } from "@/components/ui/Section";
import { Window } from "@/components/ui/Window";
import { nextSteps } from "@/content/next-steps";
import { isPublicReference } from "@/lib/inquiry-reference";
import { pageMetadata } from "@/lib/metadata";
import { primaryAction } from "@/lib/site";

/** Title and description; never indexed (a confirmation page has nothing to search for). */
export const metadata: Metadata = pageMetadata({
  title: "Thank you",
  description: "Confirmation that your project brief reached AIDIS, and what happens next.",
  path: "/thank-you",
  index: false,
});

/**
 * The confirmation box, which depends on the reference in the address.
 *
 * Input: `searchParams`, a promise of the query string (`ref` is the brief's reference).
 * Output: a success message with the reference, or, without a valid reference, a neutral note
 * with a link to start a brief.
 *
 * Why: the reference is request-time data, so it renders inside a Suspense boundary while the
 * rest of the page stays static. Only a well-formed reference ("AID-XXXX-XXXX") is shown, so
 * the page never echoes arbitrary text from the address.
 */
async function Confirmation({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ref = (await searchParams).ref;
  const reference = typeof ref === "string" && isPublicReference(ref) ? ref : null;
  if (!reference) {
    return (
      <Alert tone="info" title="No brief reference found">
        <p>
          This page confirms a brief after it is sent. If you have not sent one yet, you can start
          one now.
        </p>
        <p className="mt-3">
          <TextLink href={primaryAction.href}>Start a project brief</TextLink>
        </p>
      </Alert>
    );
  }
  return (
    <Alert tone="success" role="status" title="We received your project brief">
      <p>
        Your reference is <strong className="font-mono font-normal">{reference}</strong>. We will
        reply to the email address you gave.
      </p>
      <p className="mt-2">Please keep the reference if you contact us about this brief.</p>
    </Alert>
  );
}

/**
 * The Thank-you page.
 *
 * Input: `searchParams` from Next.js (the `ref` query value).
 * Output: the page header, the confirmation window, the next steps and two links.
 *
 * Why: Next.js renders this default export for "/thank-you".
 */
export default function ThankYouPage({ searchParams }: PageProps<"/thank-you">) {
  return (
    <PageTransition>
      <PageHeader
        title="Thank you"
        titleSize="compact"
        intro={<p>Your brief is with us. Here is what happens next.</p>}
      />
      <Section>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,32rem)_minmax(0,1fr)] lg:gap-16">
          <Window label="Message" className="shadow-px-lg" bodyClassName="p-5 sm:p-6">
            {/* Shown for the instant the reference is being read. */}
            <Suspense fallback={<p className="text-muted">Checking your brief reference…</p>}>
              <Confirmation searchParams={searchParams} />
            </Suspense>
          </Window>
          <section aria-labelledby="next-title" className="w-full">
            <h2 id="next-title" className="text-h3 text-ink">
              What happens next
            </h2>
            {/* Step 1 (sending the brief) is done, so only the steps ahead are listed. */}
            <ol className="mt-4 border-b border-line">
              {nextSteps.slice(1).map((step, i) => (
                <li
                  key={step.title}
                  className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 border-t border-line py-4"
                >
                  <span className="inline-flex size-9 items-center justify-center border-2 border-outline bg-lavender-fill pixel text-pixel text-lavender-ink shadow-px-sm">
                    <span className="sr-only">Step </span>
                    {String(i + 2).padStart(2, "0")}
                  </span>
                  <p>
                    <span className="block font-medium text-ink">{step.title}</span>
                    <span className="block text-muted">{step.text}</span>
                  </p>
                </li>
              ))}
            </ol>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
              <ButtonLink href="/work" variant="primary">
                See our work
              </ButtonLink>
              <TextLink href="/">Back to the homepage</TextLink>
            </div>
          </section>
        </div>
      </Section>
    </PageTransition>
  );
}
