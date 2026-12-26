/**
 * @file Next.js proxy (formerly "middleware"): the private staff area, and real 404s for
 * unknown service and project addresses.
 *
 * What it does:
 * - on /admin routes, runs Clerk's middleware when Clerk is enabled, and lets the request
 *   straight through otherwise;
 * - on /services/<slug> and /work/<slug>, answers an unknown slug with the site's not-found
 *   page and a genuine HTTP 404 status.
 *
 * Why it exists: Clerk runs only for the private staff area. Public pages never pass through
 * it, so they stay static and load no third-party script. Authorisation itself happens in
 * lib/server/auth.ts, which re-checks the staff record on every request.
 * The slug check is needed because, with Cache Components, a page's own notFound() runs after
 * the response has already started with status 200 (Next.js docs: loading.md "Status codes"),
 * so the first visit to an unknown slug was a "soft 404" for search engines. The docs
 * recommend checking the slug here, before streaming starts.
 */
import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { clerkEnabled } from "@/lib/clerk-config";
import { isUnknownDetailPath } from "@/lib/detail-paths";

// Created once at module load and reused for every request.
const withClerk = clerkMiddleware();

/** An address that no route serves, so rendering it shows the site's not-found page. */
const NOT_FOUND_PATH = "/_not-found-page";

/**
 * Handles a request before it reaches the page.
 *
 * Input: `request`, the incoming request; `event`, the fetch event Clerk needs.
 * Output: for an unknown detail slug, the not-found page with status 404; for /admin, Clerk's
 * response (session attached) or a plain "continue" response.
 *
 * Why: real 404s for search engines, and the Clerk session for the admin pages (Clerk is
 * skipped when it is disabled: development sign-in, tests).
 */
export default function proxy(request: NextRequest, event: NextFetchEvent) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/services/") || pathname.startsWith("/work/")) {
    if (!isUnknownDetailPath(pathname)) return NextResponse.next();
    // Show the normal not-found page, but with the 404 status set before anything streams.
    return NextResponse.rewrite(new URL(NOT_FOUND_PATH, request.url), { status: 404 });
  }
  if (!clerkEnabled()) return NextResponse.next();
  return withClerk(request, event);
}

/** The admin area and the two detail routes go through this proxy; nothing else does. */
export const config = {
  matcher: ["/admin", "/admin/:path*", "/services/:slug", "/work/:slug"],
};
