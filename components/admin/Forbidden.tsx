/**
 * @file The "you may not enter the inbox" screen for signed-in staff.
 *
 * What it does: shows a heading and an error alert explaining why a valid
 * sign-in was still refused (not invited / deactivated, or no two-step
 * verification).
 *
 * Why it exists: the admin pages need one consistent 403-style message that
 * tells the person what to do next instead of a blank or generic error.
 */
import { Alert } from "@/components/ui/Alert";
import type { Denied } from "@/lib/server/auth";

// One title and explanation per refusal reason, so each case tells the person how to fix it.
const copy: Record<Denied, { title: string; body: string }> = {
  forbidden: {
    title: "Access not allowed",
    body: "Your sign-in is valid, but this identity has not been invited to the AIDIS inbox or has been deactivated. Ask the inbox owner to add you.",
  },
  "mfa-required": {
    title: "Two-step verification required",
    body: "The inbox only opens for sessions that passed a second sign-in step. Turn on two-step verification from your profile menu (top right) under Security, then sign out and sign in again.",
  },
};

/**
 * Signed in, but kept out of the inbox (HTTP 403 semantics).
 *
 * Input: `reason`, why access was denied ("forbidden" or "mfa-required").
 * Output: a page heading plus an error alert with the matching explanation.
 *
 * Why: the person is signed in correctly, so they need to know the exact
 * reason they were refused and how to get access.
 */
export function Forbidden({ reason }: { reason: Denied }) {
  const { title, body } = copy[reason];
  return (
    <div className="container-site max-w-2xl py-16">
      <h1 className="text-h2 text-ink">{title}</h1>
      <Alert tone="error" className="mt-6">
        {body}
      </Alert>
    </div>
  );
}
