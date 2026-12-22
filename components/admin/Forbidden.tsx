import { Alert } from "@/components/ui/Alert";
import type { Denied } from "@/lib/server/auth";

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

/** Signed in, but kept out of the inbox (HTTP 403 semantics). */
export function Forbidden({ reason }: { reason: Denied }) {
  const { title, body } = copy[reason];
  return (
    <div className="container-site max-w-2xl py-16">
      <h1 className="text-title-sm font-bold text-white">{title}</h1>
      <Alert tone="error" className="mt-6">
        {body}
      </Alert>
    </div>
  );
}
