"use client";

import { ErrorPanel } from "@/components/layout/ErrorPanel";

/**
 * Public pages: keeps the site header and footer (it sits inside the (site) layout). The top
 * padding matches a first screen (components/layout/Stage), clearing the fixed header.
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
