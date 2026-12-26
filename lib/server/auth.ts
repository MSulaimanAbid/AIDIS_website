/**
 * @file Staff authentication and authorisation for the admin inbox.
 *
 * What it does: works out who is signed in (Clerk or the development sign-in),
 * checks they are active staff with a second factor, and offers guards for
 * admin pages and server actions plus the dev sign-in/sign-out cookie helpers.
 *
 * Why it exists: every admin page and staff action goes through these checks,
 * so access rules live in one place. Details below.
 */
import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { clerkEnabled } from "@/lib/clerk-config";
import { db } from "./db";
import { serverEnv } from "./env";
import {
  createSessionToken,
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  verifySessionToken,
} from "./session";

/*
 * Staff authentication (roadmap §10.1).
 *  - Clerk (managed identity provider) signs staff in. A Clerk user is only let in when an active
 *    staff row has their Clerk user ID as `idp_subject` (added with `npm run staff -- add …`) and the
 *    session has passed a second factor.
 *  - The development sign-in (seeded `dev:` identities, signed cookie) exists only when
 *    DEV_LOGIN_ENABLED, which the env schema refuses outside APP_ENV=development.
 * Roles live in our database, never in Clerk, and are re-read on every request.
 */

export type StaffRole = "owner" | "member";
export type Staff = { id: string; role: StaffRole; displayName: string };
export type SignInMethod = "clerk" | "dev";
/** Why a signed-in person is still kept out of the inbox. */
export type Denied = "forbidden" | "mfa-required";

/** The three possible results of checking a request. */
export type AuthState =
  | { kind: "signed-out" }
  | { kind: "denied"; reason: Denied; via: SignInMethod }
  | { kind: "signed-in"; staff: Staff; via: SignInMethod };

/**
 * Says whether the development sign-in is on.
 *
 * Input: none. Output: the DEV_LOGIN_ENABLED setting.
 * Why: the sign-in page and identity lookup only offer the dev cookie when allowed.
 */
export function devSignInEnabled(): boolean {
  return serverEnv().DEV_LOGIN_ENABLED; // env schema refuses true outside APP_ENV=development
}

/** Who the request says it is, before the staff table is checked. */
type Identity = { subject: string; via: SignInMethod; secondFactor: boolean };

/**
 * Reads the signed-in identity from the request.
 *
 * Input: none; reads the dev session cookie and/or the Clerk session.
 * Output: the identity (subject, sign-in method, whether a second factor was
 * passed), or null when nobody is signed in.
 *
 * Why: separates "who is this?" from "may they come in?", which getAuthState decides.
 */
async function currentIdentity(): Promise<Identity | null> {
  // The dev cookie is checked first; it counts as having passed a second factor.
  if (devSignInEnabled()) {
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    const payload = verifySessionToken(token, serverEnv().SESSION_SECRET);
    if (payload) return { subject: payload.sub, via: "dev", secondFactor: true };
  }
  if (clerkEnabled()) {
    const session = await auth();
    if (!session.userId) return null;
    // factorVerificationAge = minutes since [first, second] factor; -1 = never in this session.
    const secondFactor = (session.factorVerificationAge?.[1] ?? -1) >= 0;
    return { subject: session.userId, via: "clerk", secondFactor };
  }
  return null;
}

/**
 * Resolves the signed-in identity and re-checks the staff record on every call.
 *
 * Input: none (reads the current request).
 * Output: signed-out; denied ("forbidden" if not active staff, "mfa-required"
 * if no second factor); or signed-in with the staff id, role and name.
 *
 * Why: roles and deactivation take effect at once because nothing is cached.
 */
export async function getAuthState(): Promise<AuthState> {
  // Always per request: never part of a prerender or prefetch (the expiry check reads the clock).
  await connection();
  const identity = await currentIdentity();
  if (!identity) return { kind: "signed-out" };
  const { rows } = await db().query<{ id: string; role: StaffRole; display_name: string }>(
    "SELECT id, role, display_name FROM staff WHERE idp_subject = $1 AND active",
    [identity.subject],
  );
  const row = rows[0];
  if (!row) return { kind: "denied", reason: "forbidden", via: identity.via };
  if (!identity.secondFactor) return { kind: "denied", reason: "mfa-required", via: identity.via };
  return {
    kind: "signed-in",
    via: identity.via,
    staff: { id: row.id, role: row.role, displayName: row.display_name },
  };
}

/**
 * For admin pages: redirects when signed out; returns the reason when denied (page shows it).
 *
 * Input: none.
 * Output: the Staff member, or a Denied reason. Signed-out visitors are
 * redirected to /admin/sign-in (this never returns for them).
 *
 * Why: one call at the top of each admin page enforces access.
 */
export async function requireStaffPage(): Promise<Staff | Denied> {
  const state = await getAuthState();
  if (state.kind === "signed-out") redirect("/admin/sign-in");
  return state.kind === "signed-in" ? state.staff : state.reason;
}

/** Thrown by requireStaffAction; `status` is 401 (not signed in) or 403 (not allowed). */
export class AuthError extends Error {
  /**
   * Input: `status`, 401 or 403. Output: an error whose message is "unauthorized" or "forbidden".
   * Why: callers can map it straight to an HTTP-style response.
   */
  constructor(public readonly status: 401 | 403) {
    super(status === 401 ? "unauthorized" : "forbidden");
  }
}

/**
 * For staff mutations (server actions): same-origin check on top of Next's built-in action origin
 * protection and SameSite cookies, then session + active membership + role.
 *
 * Input: `role`, "owner" to allow only owners, or "any" (default) for any active staff.
 * Output: the Staff member performing the action. Throws AuthError(401) when
 * signed out, AuthError(403) on a cross-origin request, denial or missing role.
 *
 * Why: server actions can be called directly, so each one must check access itself.
 */
export async function requireStaffAction(role: StaffRole | "any" = "any"): Promise<Staff> {
  const h = await headers();
  // The Origin header's host must match this site's host (behind a proxy, the forwarded host).
  const origin = h.get("origin");
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!origin || !host || new URL(origin).host !== host) throw new AuthError(403);
  const state = await getAuthState();
  if (state.kind === "signed-out") throw new AuthError(401);
  if (state.kind === "denied") throw new AuthError(403);
  if (role === "owner" && state.staff.role !== "owner") throw new AuthError(403);
  return state.staff;
}

/**
 * Development sign-in only (see app/admin/actions.ts).
 *
 * Input: `subject`, the seeded identity, e.g. "dev:owner".
 * Output: a promise; sets a signed, HTTP-only session cookie scoped to /admin.
 *
 * Why: lets developers and tests use the inbox without Clerk.
 */
export async function signInWithSubject(subject: string) {
  const env = serverEnv();
  (await cookies()).set(SESSION_COOKIE, createSessionToken(subject, env.SESSION_SECRET), {
    httpOnly: true,
    // HTTPS-only cookie when the site runs on HTTPS (local http://localhost still works).
    secure: env.APP_ORIGIN.startsWith("https://"),
    sameSite: "lax",
    path: "/admin", // never sent with public page requests
    maxAge: SESSION_TTL_SECONDS,
  });
}

/**
 * Ends a development session. Clerk sessions end in the browser (Clerk's sign-out).
 *
 * Input: none. Output: a promise; deletes the dev session cookie.
 * Why: the path must match the one used when the cookie was set, or it is not removed.
 */
export async function signOut() {
  (await cookies()).delete({ name: SESSION_COOKIE, path: "/admin" });
}
