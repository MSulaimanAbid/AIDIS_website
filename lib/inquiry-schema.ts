import { z } from "./zod";
import { serviceSlugs } from "@/content/services";

/*
 * Inquiry validation shared by the browser form and the server API (roadmap §9.2) so both apply
 * exactly the same rules.
 */

export const inquiryServiceValues = [...serviceSlugs, "unsure"] as const;
export type InquiryService = (typeof inquiryServiceValues)[number];

export const inquiryLimits = {
  name: { min: 1, max: 100 },
  email: { max: 254 },
  company: { max: 120 },
  message: { min: 20, max: 2000 },
  attributionTag: { max: 64 },
} as const;

const attributionTag = /^[A-Za-z0-9_-]{1,64}$/;
const attributionKeys = ["source", "medium", "campaign", "content"] as const;
export type Attribution = Partial<Record<(typeof attributionKeys)[number], string>>;

/** Keeps only well-formed tags; invalid ones are discarded rather than rejected (roadmap §9.2). */
export function sanitizeAttribution(raw: unknown): Attribution | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const out: Attribution = {};
  for (const key of attributionKeys) {
    const value = (raw as Record<string, unknown>)[key];
    if (typeof value === "string" && attributionTag.test(value)) out[key] = value;
  }
  return Object.keys(out).length ? out : undefined;
}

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
    .pipe(z.email("Enter an email address like name@example.com.")),
  company: z
    .string()
    .trim()
    .max(
      inquiryLimits.company.max,
      `Company must be ${inquiryLimits.company.max} characters or fewer.`,
    )
    .optional()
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

export type InquiryValidation =
  { ok: true; data: Inquiry } | { ok: false; fieldErrors: Partial<Record<InquiryField, string>> };

export function validateInquiry(input: unknown): InquiryValidation {
  const result = inquirySchema.safeParse(input);
  if (result.success) return { ok: true, data: result.data };
  const fieldErrors: Partial<Record<InquiryField, string>> = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0] as InquiryField;
    fieldErrors[field] ??= issue.message;
  }
  return { ok: false, fieldErrors };
}
