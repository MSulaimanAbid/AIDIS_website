"use client";

import type { ReactNode } from "react";
import { InquiryForm } from "./InquiryForm";

/**
 * The contact page's form: preselects the service from `?service=` (editable). The form renders in
 * the static page; only a small URL reader inside it waits for the search params, so no Suspense
 * boundary is needed around this component.
 */
export function InquiryFormWithParams({ submitNote }: { submitNote?: ReactNode }) {
  return <InquiryForm serviceFromUrl submitNote={submitNote} />;
}
