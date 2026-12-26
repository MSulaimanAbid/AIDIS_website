/**
 * @file Server actions for staff sign-in and sign-out on the admin area.
 *
 * What it does: signs a staff member in with the development-only login, or
 * signs the current staff member out, then redirects to the right page.
 *
 * Why it exists: the sign-in page and the admin header post their forms here,
 * so the session work runs on the server and works without JavaScript.
 */
"use server";

import { redirect } from "next/navigation";
import { devSignInEnabled, signInWithSubject, signOut } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

/**
 * Development-only sign-in: signs in as a seeded dev staff member.
 *
 * Input: `formData` from the sign-in form, with a `subject` field (the staff
 * member's identity-provider subject, e.g. "dev:...").
 * Output: never returns normally; redirects to the inbox on success, or back to
 * the sign-in page with `?error=disabled` or `?error=unknown`.
 *
 * Why: lets developers test the admin area without a real identity provider.
 * It refuses unless DEV_LOGIN_ENABLED (which env validation forbids outside
 * development).
 */
export async function devSignInAction(formData: FormData) {
  if (!devSignInEnabled()) redirect("/admin/sign-in?error=disabled");
  const subject = String(formData.get("subject") ?? "");
  // Only an active staff row whose subject starts with "dev:" may be used,
  // so this path can never sign in as a real (production) account.
  const { rowCount } = await db().query(
    "SELECT 1 FROM staff WHERE idp_subject = $1 AND active AND idp_subject LIKE 'dev:%'",
    [subject],
  );
  if (!rowCount) redirect("/admin/sign-in?error=unknown");
  await signInWithSubject(subject);
  redirect("/admin/inquiries");
}

/**
 * Signs the current staff member out.
 *
 * Input: none.
 * Output: never returns normally; redirects to the sign-in page with
 * `?signed-out=1` so it can confirm the sign-out.
 *
 * Why: ends the staff session from the admin header's sign-out button.
 */
export async function signOutAction() {
  await signOut();
  redirect("/admin/sign-in?signed-out=1");
}
