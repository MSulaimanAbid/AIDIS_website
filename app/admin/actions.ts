"use server";

import { redirect } from "next/navigation";
import { devSignInEnabled, signInWithSubject, signOut } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

/** Development-only sign-in: refuses unless DEV_LOGIN_ENABLED (which env validation forbids outside development). */
export async function devSignInAction(formData: FormData) {
  if (!devSignInEnabled()) redirect("/admin/sign-in?error=disabled");
  const subject = String(formData.get("subject") ?? "");
  const { rowCount } = await db().query(
    "SELECT 1 FROM staff WHERE idp_subject = $1 AND active AND idp_subject LIKE 'dev:%'",
    [subject],
  );
  if (!rowCount) redirect("/admin/sign-in?error=unknown");
  await signInWithSubject(subject);
  redirect("/admin/inquiries");
}

export async function signOutAction() {
  await signOut();
  redirect("/admin/sign-in?signed-out=1");
}
