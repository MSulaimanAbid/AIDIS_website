"use client";

import { ErrorPanel } from "@/components/layout/ErrorPanel";

/** Public pages: keeps the site header and footer (it sits inside the (site) layout). */
export default function SiteError({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorPanel error={error} retry={retry} homeHref="/" homeLabel="Go to the homepage" />;
}
