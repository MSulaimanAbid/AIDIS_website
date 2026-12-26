/**
 * @file Next.js proxy (formerly "middleware") for the private staff area.
 *
 * What it does: runs Clerk's middleware on /admin routes when Clerk is enabled,
 * and lets the request straight through otherwise.
 *
 * Why it exists: Clerk runs only for the private staff area. Public pages
 * never pass through it, so they stay static and load no third-party script.
 * Authorisation itself happens in lib/server/auth.ts, which re-checks the
 * staff record on every request.
 */
import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { clerkEnabled } from "@/lib/clerk-config";

// Created once at module load and reused for every request.
const withClerk = clerkMiddleware();

/**
 * Handles one /admin request before it reaches the page.
 *
 * Input: `request`, the incoming request; `event`, the fetch event Clerk needs.
 * Output: Clerk's response (session attached) or a plain "continue" response.
 *
 * Why: attaches the Clerk session for the admin pages, and skips Clerk when it
 * is disabled (development sign-in, tests).
 */
export default function proxy(request: NextRequest, event: NextFetchEvent) {
  if (!clerkEnabled()) return NextResponse.next();
  return withClerk(request, event);
}

/** Only the admin area goes through this proxy. */
export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
