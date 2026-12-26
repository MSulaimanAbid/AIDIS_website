/**
 * @file The Privacy page ("/privacy"), currently a draft.
 *
 * What it does: shows a draft notice, a contents list and the privacy text in six parts (who we
 * are, what we collect, why, providers, retention, access and removal).
 *
 * Why it exists: visitors who send a brief need to know how their information is handled. It
 * stays out of search results until the open decisions below are made.
 */
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import type { ReactNode } from "react";
import { PageHeader } from "@/components/sections/PageHeader";
import { Alert } from "@/components/ui/Alert";
import { textLinkClasses } from "@/components/ui/Button";
import { Section } from "@/components/ui/Section";
import { site } from "@/lib/site";
import { EmailText } from "@/components/ui/EmailText";
import { PageTransition } from "@/components/motion/PageTransition";

/*
 * DRAFT (roadmap §10.1, §14): hosting, analytics, email provider and the retention schedule are
 * founder decisions still open. The page must not be published as final until they are confirmed,
 * so it is excluded from search indexing and carries a visible notice.
 */
export const metadata: Metadata = pageMetadata({
  title: "Privacy",
  description: "How AIDIS handles information sent through this website.",
  path: "/privacy",
  index: false, // draft until hosting, email, analytics and retention decisions are made
});

/** Section ids and titles, for the contents list. */
const privacyParts = [
  ["operator", "Who we are"],
  ["collected", "What we collect"],
  ["purpose", "Why we use it"],
  ["analytics", "Visit statistics and browser storage"],
  ["providers", "Service providers"],
  ["retention", "How long we keep it"],
  ["rights", "Access and removal"],
] as const;

/** Link style for the email addresses in the text, computed once and reused. */
const emailLinkClasses = textLinkClasses();

/**
 * One titled part of the privacy notice.
 *
 * Input: `id`, the heading id (also the target of the contents link); `title`, the heading
 * text; `children`, the part's paragraphs.
 * Output: a section with a heading and the content below a hairline.
 *
 * Why: keeps every part laid out the same and labelled for screen readers.
 */
function Part({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="border-t border-line pt-8">
      <h2 id={id} className="text-h3 text-ink">
        {title}
      </h2>
      <div className="mt-4 flex flex-col gap-4 text-muted">{children}</div>
    </section>
  );
}

/**
 * The contents list for the notice.
 *
 * Input: none (reads `privacyParts`).
 * Output: a nav with one in-page link per part.
 *
 * Why: lets readers jump to a part. Plain links: a list before the text on smaller screens, a
 * sticky 240px column beside it from 1024px.
 */
function Contents() {
  return (
    <nav
      aria-label="Contents"
      className="lg:sticky lg:top-24 lg:self-start lg:border-t lg:border-line lg:pt-8"
    >
      <p className="text-small font-medium text-ink">Contents</p>
      <ol className="mt-2 text-body">
        {privacyParts.map(([id, title]) => (
          <li key={id}>
            <a
              href={`#${id}`}
              className="inline-flex min-h-11 items-center text-muted underline decoration-transparent underline-offset-4 transition-colors duration-150 hover:text-ink hover:decoration-line-strong"
            >
              {title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/**
 * Renders the Privacy page.
 *
 * Input: none.
 * Output: the header with the draft notice, the contents list and the notice text.
 *
 * Why: Next.js renders this default export for "/privacy". Document layout: a compact
 * left-aligned header with the draft notice, then the contents and the text (about 65
 * characters a line at 18px).
 */
export default function PrivacyPage() {
  return (
    <PageTransition>
      <PageHeader
        title="Privacy information"
        titleSize="compact"
        intro={<p>How {site.name} handles information sent through this website.</p>}
      >
        <Alert tone="warning" title="Draft — not yet final" className="w-full max-w-[38rem]">
          Some details below, including our service providers and how long we keep information, are
          still being confirmed. This page will be updated before the website launches.
        </Alert>
      </PageHeader>
      <Section>
        <div className="grid gap-10 lg:grid-cols-[15rem_minmax(0,38rem)] lg:gap-16 xl:gap-24">
          <Contents />
          <div className="flex min-w-0 flex-col gap-10 text-body-lg">
            <Part id="operator" title="Who we are">
              <p>
                This website is operated by {site.name} — {site.fullName}, a technology studio based
                in {site.location}.
              </p>
              <p>
                Contact for privacy questions:{" "}
                <a href={`mailto:${site.email}`} className={emailLinkClasses}>
                  <EmailText email={site.email} />
                </a>
              </p>
            </Part>

            <Part id="collected" title="What we collect">
              <p>When you send a project brief through the contact form we receive:</p>
              <ul className="list-disc space-y-2 pl-5">
                <li>your name and email address;</li>
                <li>your company name, if you choose to give it;</li>
                <li>the service you selected and your message;</li>
                <li>
                  if you arrived through a tagged link, the campaign tags in that link (source,
                  medium, campaign and content);
                </li>
                <li>the date and time you sent it.</li>
              </ul>
              <p>
                To stop repeated or automated submissions, we also record your internet (IP) address
                with a count of recent submissions. It is not stored with your inquiry and is
                deleted after about one day.
              </p>
              <p>
                The sample workflows on this website run entirely in your browser. Nothing you enter
                or click in them is sent to us.
              </p>
              <p>
                Please don’t send passwords, customer details or private files through the form.
              </p>
            </Part>

            <Part id="purpose" title="Why we use it">
              <p>
                We use the information only to read and reply to your inquiry and to follow up on a
                possible project. We don’t send names, email addresses or messages to analytics
                services.
              </p>
            </Part>

            <Part id="analytics" title="Visit statistics and browser storage">
              <p>
                We count page visits and a few actions (which service pages and sample workflows are
                opened, when a brief is started and when one is sent, with the service chosen) using
                PostHog in its cookie-free mode. Addresses are shortened before they are sent: the
                query part of a page address is removed except campaign tags, and the referring site
                keeps only its domain. No names, email addresses, messages or anything you type are
                sent. Nothing is sent if your browser asks sites not to track you.
              </p>
              <p>
                This website sets no cookies for visitors. It keeps one small note in your browser’s
                session storage so the opening animation plays only once per tab; it is cleared when
                you close the tab. Staff who sign in to our private inbox use sign-in cookies from
                our authentication provider.
              </p>
              <p>
                <strong className="font-medium">To confirm:</strong> whether PostHog stores visitor
                IP addresses or locations for this project.
              </p>
            </Part>

            <Part id="providers" title="Service providers">
              <p>We use these providers to run the website:</p>
              <ul className="list-disc space-y-2 pl-5">
                <li>Vercel: website hosting;</li>
                <li>Neon: the database that stores inquiries (servers in Singapore);</li>
                <li>
                  PostHog: visit statistics, as described above (servers in the United States);
                </li>
                <li>Clerk: sign-in for our staff only;</li>
                <li>
                  Resend: email notifications to our staff, which contain only the inquiry’s
                  reference, service and time, never your details.
                </li>
              </ul>
              <p>
                <strong className="font-medium">To confirm:</strong> this list, once hosting and
                email are set up for the launch domain.
              </p>
            </Part>

            <Part id="retention" title="How long we keep it">
              <p>
                <strong className="font-medium">To confirm:</strong> how long inquiries are kept
                before they are deleted. The period will also apply to our internal notes about your
                inquiry.
              </p>
            </Part>

            <Part id="rights" title="Access and removal">
              <p>
                To see the information we hold about you or ask us to remove it, email{" "}
                <a href={`mailto:${site.email}`} className={emailLinkClasses}>
                  <EmailText email={site.email} />
                </a>{" "}
                from the address you used to contact us.
              </p>
            </Part>
          </div>
        </div>
      </Section>
    </PageTransition>
  );
}
