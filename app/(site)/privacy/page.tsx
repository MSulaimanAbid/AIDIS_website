import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import type { ReactNode } from "react";
import { PageHeader } from "@/components/sections/PageHeader";
import { Alert } from "@/components/ui/Alert";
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

/** Section ids and titles, for the quick links on the first screen. */
const privacyParts = [
  ["operator", "Who we are"],
  ["collected", "What we collect"],
  ["purpose", "Why we use it"],
  ["providers", "Service providers"],
  ["retention", "How long we keep it"],
  ["rights", "Access and removal"],
] as const;

function Part({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="scroll-mt-28 border-t border-line pt-8">
      <h2 id={id} className="text-subtitle font-semibold text-white">
        {title}
      </h2>
      <div className="mt-3 flex flex-col gap-3 text-muted">{children}</div>
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <PageTransition>
      <PageHeader
        arc
        centered
        eyebrow="Privacy · Draft"
        title="Privacy information"
        intro={<p>How {site.name} handles information sent through this website.</p>}
        footer={
          <nav aria-label="On this page" className="md:mx-auto md:w-fit">
            <ul className="grid gap-2 sm:grid-cols-2 md:flex md:flex-wrap md:justify-center">
              {privacyParts.map(([id, title]) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    className="flex min-h-11 items-center rounded-full glass-soft px-4 text-sm font-medium text-white transition-colors duration-200 hover:border-lavender/60"
                  >
                    {title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        }
      />
      <Section>
        <div className="flex measure flex-col gap-10">
          <Alert tone="warning" title="Draft — not yet final">
            Some details below, including our service providers and how long we keep information,
            are still being confirmed. This page will be updated before the website launches.
          </Alert>

          <Part id="operator" title="Who we are">
            <p>
              This website is operated by {site.name} — {site.fullName}, a technology studio based
              in {site.location}.
            </p>
            <p>
              Contact for privacy questions:{" "}
              <a
                href={`mailto:${site.email}`}
                className="font-semibold text-lavender underline underline-offset-4"
              >
                <EmailText email={site.email} />
              </a>
            </p>
          </Part>

          <Part id="collected" title="What we collect">
            <p>When you send a project brief through the contact form we receive:</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>your name and email address;</li>
              <li>your company name, if you choose to give it;</li>
              <li>the service you selected and your message;</li>
              <li>
                if you arrived through a tagged link, the campaign tags in that link (source,
                medium, campaign and content).
              </li>
            </ul>
            <p>
              The sample workflows on this website run entirely in your browser. Nothing you enter
              or click in them is sent to us.
            </p>
            <p>Please don’t send passwords, customer details or private files through the form.</p>
          </Part>

          <Part id="purpose" title="Why we use it">
            <p>
              We use the information only to read and reply to your inquiry and to follow up on a
              possible project. We don’t send names, email addresses or messages to analytics
              services.
            </p>
          </Part>

          <Part id="providers" title="Service providers">
            <p>
              Website hosting, database storage, email delivery and any analytics provider are being
              confirmed. They will be named here before launch.
            </p>
          </Part>

          <Part id="retention" title="How long we keep it">
            <p>
              The retention and deletion schedule is being confirmed and will be stated here before
              launch. It will also apply to our internal notes about your inquiry.
            </p>
          </Part>

          <Part id="rights" title="Access and removal">
            <p>
              To see the information we hold about you or ask us to remove it, email{" "}
              <a
                href={`mailto:${site.email}`}
                className="font-semibold text-lavender underline underline-offset-4"
              >
                <EmailText email={site.email} />
              </a>{" "}
              from the address you used to contact us.
            </p>
          </Part>
        </div>
      </Section>
    </PageTransition>
  );
}
