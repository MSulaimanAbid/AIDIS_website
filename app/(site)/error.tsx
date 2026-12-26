/**
 * @file Error screen for the public site pages (the (site) route group).
 *
 * What it does: shows the shared ErrorPanel with a retry button and a link home.
 *
 * Why it exists: Next.js shows this file when a page in this group throws while rendering,
 * so visitors get a helpful message instead of a broken page. It must be a client component
 * because Next.js error boundaries run in the browser.
 */
"use client";

import { ErrorPanel } from "@/components/layout/ErrorPanel";

/**
 * Renders the error panel for public pages.
 *
 * Input: `error`, what was thrown; `retry`, a function from Next.js that re-renders the page.
 * Output: the ErrorPanel with a homepage link.
 *
 * Why: keeps the site header and footer (it sits inside the (site) layout). The top padding
 * matches a first screen (components/layout/Stage), clearing the fixed header.
 */
export default function SiteError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <ErrorPanel
      error={error}
      retry={retry}
      homeHref="/"
      homeLabel="Go to the homepage"
      className="pt-28 md:pt-40 lg:pt-48"
    />
  );
}
