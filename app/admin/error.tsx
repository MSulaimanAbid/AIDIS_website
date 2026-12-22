"use client";

import { ErrorPanel } from "@/components/layout/ErrorPanel";

/** Staff pages: shown e.g. when the database is unreachable. The inbox data is not affected. */
export default function AdminError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <ErrorPanel error={error} retry={retry} homeHref="/admin/inquiries" homeLabel="Back to inbox" />
  );
}
