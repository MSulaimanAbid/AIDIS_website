/**
 * @file Server action that receives the contact form when the browser has no JavaScript.
 *
 * What it does: reads the posted form, picks a request key, hands the brief to the shared
 * submitInquiry service and turns its result into a state the form can show.
 *
 * Why it exists: the inquiry form must still work without JavaScript (roadmap §9.2). With
 * JavaScript the form uses lib/inquiry-client.ts and POST /api/inquiries instead; both paths
 * share the same validator and storage on the server.
 */
"use server";

import { headers } from "next/headers";
import type { InquiryField } from "@/lib/inquiry-schema";
import { canonicalJson, isValidRequestKey, sha256 } from "@/lib/server/digest";
import { submitInquiry } from "@/lib/server/inquiries";
import { logError } from "@/lib/server/log";
import { clientAddress } from "@/lib/server/rate-limit";

/** The text of every form field, keyed by field name. */
export type InquiryFormValues = Record<InquiryField, string>;

/** What the form shows after a send: the outcome, the values to keep, and any extras. */
export type InquiryFormState = {
  status: "idle" | "invalid" | "success" | "rate-limited" | "unavailable";
  values: InquiryFormValues;
  fieldErrors?: Partial<Record<InquiryField, string>>;
  reference?: string;
  retryAfterSeconds?: number;
};

/** The form fields this action reads from the posted FormData. */
const fields: InquiryField[] = ["name", "email", "company", "service", "message"];

/**
 * Server form action for visitors without JavaScript (roadmap §9.2).
 *
 * Input: `_prev`, the previous form state (required by useActionState, unused here);
 * `formData`, the posted form fields.
 * Output: a Promise of the new InquiryFormState (success, invalid, rate-limited or unavailable),
 * always carrying the submitted values so the form can be refilled. Without JavaScript the
 * confirmation (with its reference) is shown in place: the /thank-you page reads its reference
 * at request time, which streams in a part of the page only JavaScript can reveal.
 *
 * Why: uses the same validator and storage path as POST /api/inquiries. Without a
 * client-generated key, the request key is derived from the payload and address, so a
 * double-posted form still stores one inquiry.
 */
export async function submitInquiryAction(
  _prev: InquiryFormState,
  formData: FormData,
): Promise<InquiryFormState> {
  // Read every field as a string; a missing field becomes "".
  const values = Object.fromEntries(
    fields.map((f) => [f, String(formData.get(f) ?? "")]),
  ) as InquiryFormValues;
  const address = clientAddress(await headers());
  // Use the key the page supplied if it is well formed; otherwise derive one from the content
  // and address so an identical repost maps to the same key.
  const provided = formData.get("requestKey");
  const requestKey = isValidRequestKey(typeof provided === "string" ? provided : null)
    ? (provided as string)
    : `form-${sha256(canonicalJson(values) + address).slice(0, 48)}`;

  try {
    const result = await submitInquiry({
      payload: values,
      requestKey,
      clientAddress: address,
      // Hidden "website" field: real visitors leave it empty, bots tend to fill it.
      honeypot: String(formData.get("website") ?? ""),
    });
    switch (result.kind) {
      case "created":
      case "duplicate":
      case "spam":
        // New, repeated and spam sends all look like success; spam is not stored, but the
        // bot is not told so.
        return { status: "success", values, reference: result.reference };
      case "invalid":
        return { status: "invalid", values, fieldErrors: result.fieldErrors };
      case "rate-limited":
        return { status: "rate-limited", values, retryAfterSeconds: result.retryAfterSeconds };
      // The key was already used with different content: delivery cannot be confirmed.
      case "conflict":
        return { status: "unavailable", values };
    }
  } catch (error) {
    // Unexpected failure (e.g. storage down): log it and show the "unavailable" message.
    logError("inquiry_action_failed", error);
    return { status: "unavailable", values };
  }
}
