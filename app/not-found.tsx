/**
 * @file The site-wide 404 page.
 *
 * What it does: tells the visitor the page was not found and offers a way
 * home, the primary contact link and links to every service.
 *
 * Why it exists: Next.js shows this for unknown URLs and for notFound() calls
 * that no nearer not-found page handles. It is kept out of search results.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { HeaderActions, PageHeader } from "@/components/sections/PageHeader";
import { PageTransition } from "@/components/motion/PageTransition";
import { ButtonLink, TextLink } from "@/components/ui/Button";
import { serviceHref, services } from "@/content/services";
import { primaryAction } from "@/lib/site";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false },
};

/**
 * Renders the 404 page inside the public site chrome.
 *
 * Input: none.
 * Output: a page header with "404", the heading, one sentence, a homepage
 * button, the primary action link and a list of service links.
 *
 * Why: content-height first screen: the status in Space Mono, the heading, one
 * sentence, the way home and a link to the contact page, then the five
 * services as plain links. It helps a visitor on a broken link find their way.
 */
export default function NotFound() {
  // The root not-found boundary sits above the (site) layout, so it brings the public chrome itself.
  return (
    <SiteChrome>
      <PageTransition>
        <PageHeader
          eyebrow="404"
          title="We couldn’t find that page"
          intro={
            <p>
              The link may be out of date. You can browse our services or tell us about the task
              you’d like to improve.
            </p>
          }
        >
          <HeaderActions>
            <ButtonLink href="/" variant="primary" size="lg">
              Back to the homepage
            </ButtonLink>
            <TextLink href={primaryAction.href} standalone>
              {primaryAction.label}
            </TextLink>
          </HeaderActions>
          <nav aria-label="Services" className="mt-6 w-full max-w-4xl border-t border-line pt-6">
            <p
              // Visual label only; the <nav>'s aria-label already names it for screen readers.
              aria-hidden="true"
              className="text-small font-medium text-muted"
            >
              Services
            </p>
            <ul className="mt-2 flex flex-col sm:flex-row sm:flex-wrap sm:gap-x-8">
              {services.map((s) => (
                <li key={s.slug}>
                  <Link
                    href={serviceHref(s.slug)}
                    className="inline-flex min-h-11 items-center text-body text-ink underline decoration-line-strong underline-offset-4 transition-colors duration-150 hover:text-lavender hover:decoration-lavender/40"
                  >
                    {s.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </PageHeader>
      </PageTransition>
    </SiteChrome>
  );
}
