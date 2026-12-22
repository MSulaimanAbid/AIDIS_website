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

export type AuthState =
  | { kind: "signed-out" }
  | { kind: "denied"; reason: Denied; via: SignInMethod }
  | { kind: "signed-in"; staff: Staff; via: SignInMethod };

export function devSignInEnabled(): boolean {
  return serverEnv().DEV_LOGIN_ENABLED; // env schema refuses true outside APP_ENV=development
}

type Identity = { subject: string; via: SignInMethod; secondFactor: boolean };

async function currentIdentity(): Promise<Identity | null> {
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

/** Resolves the signed-in identity and re-checks the staff record on every call. */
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

/** For admin pages: redirects when signed out; returns the reason when denied (page shows it). */
export async function requireStaffPage(): Promise<Staff | Denied> {
  const state = await getAuthState();
  if (state.kind === "signed-out") redirect("/admin/sign-in");
  return state.kind === "signed-in" ? state.staff : state.reason;
}

export class AuthError extends Error {
  constructor(public readonly status: 401 | 403) {
    super(status === 401 ? "unauthorized" : "forbidden");
  }
}

/**
 * For staff mutations (server actions): same-origin check on top of Next's built-in action origin
 * protection and SameSite cookies, then session + active membership + role.
 */
export async function requireStaffAction(role: StaffRole | "any" = "any"): Promise<Staff> {
  const h = await headers();
  const origin = h.get("origin");
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!origin || !host || new URL(origin).host !== host) throw new AuthError(403);
  const state = await getAuthState();
  if (state.kind === "signed-out") throw new AuthError(401);
  if (state.kind === "denied") throw new AuthError(403);
  if (role === "owner" && state.staff.role !== "owner") throw new AuthError(403);
  return state.staff;
}

/** Development sign-in only (see app/admin/actions.ts). */
export async function signInWithSubject(subject: string) {
  const env = serverEnv();
  (await cookies()).set(SESSION_COOKIE, createSessionToken(subject, env.SESSION_SECRET), {
    httpOnly: true,
    secure: env.APP_ORIGIN.startsWith("https://"),
    sameSite: "lax",
    path: "/admin", // never sent with public page requests
    maxAge: SESSION_TTL_SECONDS,
  });
}

/** Ends a development session. Clerk sessions end in the browser (Clerk's sign-out). */
export async function signOut() {
  (await cookies()).delete({ name: SESSION_COOKIE, path: "/admin" });
}
