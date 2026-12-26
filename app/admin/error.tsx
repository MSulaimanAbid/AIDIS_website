/**
 * @file Error boundary for the staff (admin) pages.
 *
 * What it does: shows a friendly error panel with a retry button and a link
 * back to the inbox when an admin page fails to render.
 *
 * Why it exists: Next.js uses this file as the error boundary for /admin, so a
 * failure (e.g. the database is unreachable) does not break the whole app.
 */
"use client";

import { ErrorPanel } from "@/components/layout/ErrorPanel";

/**
 * Renders the admin error panel.
 *
 * Input: `error`, the thrown error; `retry`, a function that re-renders the
 * failed segment.
 * Output: an ErrorPanel with a retry action and a "Back to inbox" link.
 *
 * Why: staff pages are shown this e.g. when the database is unreachable. The
 * inbox data is not affected.
 */
export default function AdminError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <ErrorPanel error={error} retry={retry} homeHref="/admin/inquiries" homeLabel="Back to inbox" />
  );
}
