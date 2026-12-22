"use server";

import { headers } from "next/headers";
import type { InquiryField } from "@/lib/inquiry-schema";
import { canonicalJson, isValidRequestKey, sha256 } from "@/lib/server/digest";
import { submitInquiry } from "@/lib/server/inquiries";
import { logError } from "@/lib/server/log";
import { clientAddress } from "@/lib/server/rate-limit";

export type InquiryFormValues = Record<InquiryField, string>;

export type InquiryFormState = {
  status: "idle" | "invalid" | "success" | "rate-limited" | "unavailable";
  values: InquiryFormValues;
  fieldErrors?: Partial<Record<InquiryField, string>>;
  reference?: string;
  retryAfterSeconds?: number;
};

const fields: InquiryField[] = ["name", "email", "company", "service", "message"];

/**
 * Server form action for visitors without JavaScript (roadmap §9.2). Uses the same validator and
 * storage path as POST /api/inquiries. Without a client-generated key, the request key is derived
 * from the payload and address, so a double-posted form still stores one inquiry.
 */
export async function submitInquiryAction(
  _prev: InquiryFormState,
  formData: FormData,
): Promise<InquiryFormState> {
  const values = Object.fromEntries(
    fields.map((f) => [f, String(formData.get(f) ?? "")]),
  ) as InquiryFormValues;
  const address = clientAddress(await headers());
  const provided = formData.get("requestKey");
  const requestKey = isValidRequestKey(typeof provided === "string" ? provided : null)
    ? (provided as string)
    : `form-${sha256(canonicalJson(values) + address).slice(0, 48)}`;

  try {
    const result = await submitInquiry({
      payload: values,
      requestKey,
      clientAddress: address,
      honeypot: String(formData.get("website") ?? ""),
    });
    switch (result.kind) {
      case "created":
      case "duplicate":
      case "spam":
        return { status: "success", values, reference: result.reference };
      case "invalid":
        return { status: "invalid", values, fieldErrors: result.fieldErrors };
      case "rate-limited":
        return { status: "rate-limited", values, retryAfterSeconds: result.retryAfterSeconds };
      case "conflict":
        return { status: "unavailable", values };
    }
  } catch (error) {
    logError("inquiry_action_failed", error);
    return { status: "unavailable", values };
  }
}
