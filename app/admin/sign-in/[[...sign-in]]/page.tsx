import { SignIn } from "@clerk/nextjs";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { devSignInAction } from "@/app/admin/actions";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { clerkEnabled } from "@/lib/clerk-config";
import { devSignInEnabled } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export const metadata: Metadata = { title: "Staff sign-in" };

/** Clerk's form sits inside our own card: drop its card chrome and let it fill the width. */
const clerkSignIn = (
  <SignIn
    routing="path"
    path="/admin/sign-in"
    withSignUp={false}
    appearance={{
      // Style objects, not classes: Clerk's own styles win over Tailwind's utility layer.
      elements: {
        rootBox: { width: "100%" },
        cardBox: {
          width: "100%",
          maxWidth: "none",
          boxShadow: "none",
          border: "none",
          borderRadius: 0,
        },
        card: { boxShadow: "none", border: "none", paddingInline: 0, paddingTop: 0 },
        // The page already has the one H1 ("Staff sign-in"); Clerk's own title would be a second.
        header: { display: "none" },
        // 44px touch targets (roadmap §10.3), like the rest of the site.
        socialButtonsBlockButton: { minHeight: "2.75rem" },
        formFieldInput: { minHeight: "2.75rem" },
        formButtonPrimary: { minHeight: "2.75rem" },
        footer: { background: "transparent" },
      },
    }}
  />
);

const errors: Record<string, string> = {
  disabled: "Development sign-in is turned off in this environment.",
  unknown: "That staff identity is not invited or not active.",
};

async function SignInOptions({
  searchParams,
}: {
  searchParams: PageProps<"/admin/sign-in/[[...sign-in]]">["searchParams"];
}) {
  await connection(); // request-time only: never prerender staff data
  const params = await searchParams;
  const error = typeof params.error === "string" ? errors[params.error] : undefined;
  const signedOut = params["signed-out"] === "1";
  const clerk = clerkEnabled();

  if (!clerk && !devSignInEnabled()) {
    return (
      <Alert tone="info" title="Staff sign-in is not configured">
        Clerk keys are missing in this environment, so the inbox cannot be opened. See the
        deployment guide for the required variables.
      </Alert>
    );
  }

  const notices = (
    <>
      {signedOut && (
        <Alert tone="success" role="status">
          You have signed out.
        </Alert>
      )}
      {error && (
        <Alert tone="error" role="alert">
          {error}
        </Alert>
      )}
    </>
  );

  if (!devSignInEnabled()) {
    return (
      <div className="flex flex-col gap-6">
        {notices}
        {/* Invitation-only: no sign-up link. Staff accounts are created by invitation in Clerk. */}
        {clerkSignIn}
      </div>
    );
  }

  const { rows } = await db().query<{ idp_subject: string; display_name: string; role: string }>(
    "SELECT idp_subject, display_name, role FROM staff WHERE active AND idp_subject LIKE 'dev:%' ORDER BY role, display_name",
  );

  return (
    <div className="flex flex-col gap-6">
      {notices}
      {clerk && clerkSignIn}
      <Alert tone="warning" title="Development sign-in">
        No password or multi-factor check. This option only exists when APP_ENV is development and
        DEV_LOGIN_ENABLED is true; the app refuses to start with it in any other environment.
      </Alert>
      {rows.length === 0 ? (
        <p className="text-muted">
          No development staff found. Run <code className="font-mono">npm run db:seed</code>.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((s) => (
            <li key={s.idp_subject}>
              <form action={devSignInAction}>
                <input type="hidden" name="subject" value={s.idp_subject} />
                <Button type="submit" variant="secondary" className="w-full justify-between">
                  Sign in as {s.display_name} ({s.role})
                </Button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function SignInPage(props: PageProps<"/admin/sign-in/[[...sign-in]]">) {
  return (
    <div className="container-site max-w-lg py-16">
      <h1 className="text-title-sm font-bold tracking-tight text-white">Staff sign-in</h1>
      <p className="mt-2 text-muted">The inquiry inbox is private to invited AIDIS staff.</p>
      <div className="mt-8 rounded-card border border-line bg-surface p-6">
        <Suspense fallback={<p className="text-muted">Loading…</p>}>
          <SignInOptions searchParams={props.searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
