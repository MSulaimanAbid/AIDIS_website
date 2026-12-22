import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { clerkEnabled } from "@/lib/clerk-config";

const withClerk = clerkMiddleware();

/*
 * Clerk runs only for the private staff area. Public pages never pass through it, so they stay
 * static and load no third-party script. Authorisation itself happens in lib/server/auth.ts, which
 * re-checks the staff record on every request.
 */
export default function proxy(request: NextRequest, event: NextFetchEvent) {
  if (!clerkEnabled()) return NextResponse.next();
  return withClerk(request, event);
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
