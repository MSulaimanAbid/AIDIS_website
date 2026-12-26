/**
 * @file Sends a project inquiry from the browser to the server (roadmap §9.2).
 *
 * What it does: makes the request, stops waiting after a timeout, attaches an
 * Idempotency-Key and turns the server's reply into one simple outcome.
 *
 * Why it exists: it keeps the sending logic out of the UI. It has no React and
 * no UI; components/forms/InquiryForm.tsx turns each outcome into what the
 * visitor sees. Visitors without JavaScript use the server action in
 * app/(site)/contact/actions.ts instead; both paths share the same validator
 * and storage on the server.
 */
import type { InquiryField } from "@/lib/inquiry-schema";

/**
 * How long to wait for the server, in milliseconds.
 * After this we give up; the brief may or may not have arrived, so the key is
 * kept and an identical retry cannot create a duplicate.
 */
export const REQUEST_TIMEOUT_MS = 15_000;

/**
 * Creates a new random Idempotency-Key.
 *
 * Input: none.
 * Output: a unique string, e.g. "3f2b…-…".
 *
 * Why: the server uses the key to recognise a repeated send of the same brief
 * and store it only once.
 */
export function newIdempotencyKey(): string {
  // Use the browser's UUID generator when it exists; older browsers get a
  // time-plus-random fallback that is unique enough for this purpose.
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

/** The last body sent and its key, or null before the first send. */
export type LastAttempt = { body: string; key: string } | null;

/**
 * Picks the Idempotency-Key for a send.
 *
 * Input: `body`, the JSON brief about to be sent; `last`, the previous attempt (or null).
 * Output: the previous key if the body is unchanged, otherwise a new key.
 *
 * Why: an identical retry must reuse its key so the server does not store the
 * brief twice, while an edited brief needs a new key or the server rejects it
 * as a conflict (409).
 */
export function keyFor(body: string, last: LastAttempt): string {
  return last?.body === body ? last.key : newIdempotencyKey();
}

/** Every way a send can end, so the form only has to handle these four cases. */
export type SendOutcome =
  /** Stored (201) or already stored by an earlier identical request (200). */
  | { kind: "success"; reference: string; created: boolean }
  /** 422: the server's field errors. */
  | { kind: "invalid"; fieldErrors: Partial<Record<InquiryField, string>> }
  /** 429: wait this many seconds. */
  | { kind: "rate-limited"; retryAfterSeconds: number }
  /**
   * Anything else: delivery not confirmed. `freshKey`: the key may not be reused (409, the key
   * was used with different content); a timeout or network failure keeps it for an identical retry.
   */
  | { kind: "unavailable"; freshKey: boolean };

/** The fields the server's JSON reply may contain; all are optional. */
type Reply = {
  reference?: string;
  fieldErrors?: Partial<Record<InquiryField, string>>;
  retryAfterSeconds?: number;
};

/**
 * Sends a brief to /api/inquiries and reports what happened.
 *
 * Input:
 * - `body`: the brief as a JSON string.
 * - `key`: the Idempotency-Key from `keyFor`.
 * - options: `fetchImpl` (defaults to the browser's fetch; tests pass a fake)
 *   and `timeoutMs` (defaults to REQUEST_TIMEOUT_MS).
 * Output: a Promise of a SendOutcome. It never throws, so the form never
 * needs a try/catch.
 *
 * Why: one place that knows the API's status codes, so the UI only deals with
 * the four outcomes.
 */
export async function sendInquiry(
  body: string,
  key: string,
  { fetchImpl = fetch, timeoutMs = REQUEST_TIMEOUT_MS } = {},
): Promise<SendOutcome> {
  // Cancel the request if the server takes longer than the timeout.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl("/api/inquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": key },
      body,
      signal: controller.signal,
    });
    // A reply without valid JSON (e.g. a proxy error page) is treated as empty.
    const data = (await res.json().catch(() => ({}))) as Reply;
    // 201 = newly stored, 200 = stored earlier by the same request; both carry a reference.
    if ((res.status === 201 || res.status === 200) && data.reference) {
      return { kind: "success", reference: data.reference, created: res.status === 201 };
    }
    if (res.status === 422) return { kind: "invalid", fieldErrors: data.fieldErrors ?? {} };
    if (res.status === 429) {
      // Prefer the wait time in the body, then the Retry-After header, then 10 minutes.
      return {
        kind: "rate-limited",
        retryAfterSeconds: data.retryAfterSeconds ?? Number(res.headers.get("Retry-After") ?? 600),
      };
    }
    // 409 means the key was already used for different content, so it must not be reused.
    return { kind: "unavailable", freshKey: res.status === 409 };
  } catch {
    // Timeout or network failure.
    return { kind: "unavailable", freshKey: false };
  } finally {
    // Always stop the timer so it cannot abort a request that already finished.
    clearTimeout(timer);
  }
}
