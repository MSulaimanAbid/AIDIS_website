/**
 * @file Inquiry validation shared by the browser form and the server API (roadmap §9.2).
 *
 * What it does: defines the allowed services, field limits, the Zod schema for
 * an inquiry and a helper that returns one error message per field.
 *
 * Why it exists: both sides apply exactly the same rules, so the form can show
 * errors instantly and the server can trust nothing it was not able to check.
 */
import { z } from "./zod";
import { serviceSlugs } from "@/content/services";

/** Service choices on the form: every service page plus "unsure". */
export const inquiryServiceValues = [...serviceSlugs, "unsure"] as const;
export type InquiryService = (typeof inquiryServiceValues)[number];

/** Field length limits (they match the database CHECK constraints). */
export const inquiryLimits = {
  name: { min: 1, max: 100 },
  email: { max: 254 },
  company: { max: 120 },
  message: { min: 20, max: 2000 },
  attributionTag: { max: 64 },
} as const;

// A campaign tag: letters, digits, "_" or "-", up to 64 characters.
const attributionTag = /^[A-Za-z0-9_-]{1,64}$/;
const attributionKeys = ["source", "medium", "campaign", "content"] as const;
export type Attribution = Partial<Record<(typeof attributionKeys)[number], string>>;

/**
 * Keeps only well-formed tags; invalid ones are discarded rather than rejected (roadmap §9.2).
 *
 * Input: `raw`, anything the client sent as attribution.
 * Output: an object with only the valid known tags, or undefined if none are valid.
 *
 * Why: a bad campaign tag should never stop a real inquiry from being sent.
 */
export function sanitizeAttribution(raw: unknown): Attribution | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const out: Attribution = {};
  for (const key of attributionKeys) {
    const value = (raw as Record<string, unknown>)[key];
    if (typeof value === "string" && attributionTag.test(value)) out[key] = value;
  }
  return Object.keys(out).length ? out : undefined;
}

/** The inquiry rules, with the exact messages the visitor sees. */
export const inquirySchema = z.object({
  name: z
    .string({ error: "Enter your name." })
    .trim()
    .min(inquiryLimits.name.min, "Enter your name.")
    .max(inquiryLimits.name.max, `Name must be ${inquiryLimits.name.max} characters or fewer.`),
  email: z
    .string({ error: "Enter your email address." })
    .trim()
    .min(1, "Enter your email address.")
    .max(inquiryLimits.email.max, "Email address is too long.")
    // Check the format only after trimming and length checks.
    .pipe(z.email("Enter an email address like name@example.com.")),
  company: z
    .string()
    .trim()
    .max(
      inquiryLimits.company.max,
      `Company must be ${inquiryLimits.company.max} characters or fewer.`,
    )
    .optional()
    // An empty company field becomes "not given".
    .transform((v) => (v ? v : undefined)),
  service: z.enum(inquiryServiceValues, { error: "Choose the service closest to your need." }),
  message: z
    .string({ error: "Describe the task you'd like to improve." })
    .trim()
    .min(
      inquiryLimits.message.min,
      `Tell us a little more — at least ${inquiryLimits.message.min} characters.`,
    )
    .max(
      inquiryLimits.message.max,
      `Keep the message to ${inquiryLimits.message.max} characters or fewer.`,
    ),
  attribution: z.unknown().optional().transform(sanitizeAttribution),
});

export type InquiryInput = z.input<typeof inquirySchema>;
export type Inquiry = z.output<typeof inquirySchema>;
export type InquiryField = "name" | "email" | "company" | "service" | "message";

/** Result of validation: the clean data, or one message per invalid field. */
export type InquiryValidation =
  { ok: true; data: Inquiry } | { ok: false; fieldErrors: Partial<Record<InquiryField, string>> };

/**
 * Validates an inquiry.
 *
 * Input: `input`, the raw form or JSON data.
 * Output: `{ ok: true, data }` with trimmed, cleaned values, or
 * `{ ok: false, fieldErrors }` with the first error for each field.
 *
 * Why: the form and the API both need errors keyed by field name, and only one
 * message per field so the visitor is not overwhelmed.
 */
export function validateInquiry(input: unknown): InquiryValidation {
  const result = inquirySchema.safeParse(input);
  if (result.success) return { ok: true, data: result.data };
  const fieldErrors: Partial<Record<InquiryField, string>> = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0] as InquiryField;
    // Keep the first message for a field and ignore later ones.
    fieldErrors[field] ??= issue.message;
  }
  return { ok: false, fieldErrors };
}
