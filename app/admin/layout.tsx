/**
 * @file Layout for the private staff area (/admin).
 *
 * What it does: wraps every admin page in the Clerk sign-in provider (when
 * Clerk is on) and a simple staff shell: skip link, header with the logo and
 * the signed-in staff member, and the main content area. It also tells search
 * engines not to index or cache these pages.
 *
 * Why it exists: the staff area needs its own chrome and its own identity
 * provider, kept separate from the public site so Clerk never loads there.
 */
import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { SignedInStaff } from "@/components/admin/SignedInStaff";
import { LogoMark } from "@/components/layout/Logo";
import { SkipLink } from "@/components/layout/SkipLink";
import { clerkEnabled } from "@/lib/clerk-config";

export const metadata: Metadata = {
  title: { default: "Inquiry inbox", template: "%s · AIDIS staff" },
  robots: { index: false, follow: false, nocache: true },
};

/**
 * The admin layout component.
 *
 * Input: `children`, the admin page being shown.
 * Output: the page inside the identity provider and staff shell, wrapped in Suspense.
 *
 * Why: private staff area: never cached, so it is rendered per request (no
 * prerendered shell). Suspense is needed because the inner part waits for the
 * request.
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <WithIdentityProvider>{children}</WithIdentityProvider>
    </Suspense>
  );
}

/**
 * Adds the Clerk provider around the staff shell when Clerk is switched on.
 *
 * Input: `children`, the admin page being shown.
 * Output: the AdminShell, wrapped in a dark-themed ClerkProvider when Clerk is
 * on, or on its own when it is off.
 *
 * Why: whether Clerk is on is read per request, not at build time: a build can
 * be served with Clerk switched off (CLERK_DISABLED, used by the automated
 * tests), and a prerendered shell must never disagree with the request.
 * Clerk's script loads only here, never on public pages.
 */
async function WithIdentityProvider({ children }: { children: ReactNode }) {
  // Wait for the incoming request so this is never prerendered at build time.
  await connection();
  if (!clerkEnabled()) return <AdminShell>{children}</AdminShell>;
  return (
    <ClerkProvider
      signInUrl="/admin/sign-in"
      signInFallbackRedirectUrl="/admin/inquiries"
      afterSignOutUrl="/admin/sign-in?signed-out=1"
      appearance={{
        // Clerk's components in the site's dark palette (see app/globals.css tokens).
        variables: {
          colorPrimary: "#6B35A8",
          colorPrimaryForeground: "#FFFFFF",
          colorBackground: "#130C20",
          colorForeground: "#F4F1F8",
          colorMutedForeground: "#B9B2C5",
          colorMuted: "#1B1229",
          colorInput: "#1B1229",
          colorInputForeground: "#F4F1F8",
          colorBorder: "#76708A",
          colorNeutral: "#FFFFFF",
          colorRing: "#B99AFF",
          colorDanger: "#FF9A8F",
          colorSuccess: "#7FD6A0",
          colorWarning: "#F2C46D",
        },
      }}
    >
      <AdminShell>{children}</AdminShell>
    </ClerkProvider>
  );
}

/**
 * The staff page frame.
 *
 * Input: `children`, the admin page being shown.
 * Output: a skip link, a header (logo linking to the inbox, and the signed-in
 * staff member) and a focusable <main> holding the page.
 *
 * Why: gives every staff page the same header and keyboard-friendly layout.
 * <main id="main"> is the skip link's target.
 */
function AdminShell({ children }: { children: ReactNode }) {
  return (
    <>
      <SkipLink />
      <header className="border-b border-line bg-surface text-ink">
        <div className="container-site flex min-h-15 flex-wrap items-center justify-between gap-4 py-2">
          <Link
            href="/admin/inquiries"
            className="inline-flex min-h-11 items-center gap-3 rounded-md"
          >
            <LogoMark className="size-8" />
            <span className="font-medium">
              AIDIS <span className="font-normal text-muted">· Inquiry inbox</span>
            </span>
          </Link>
          <Suspense
            // The staff name loads per request; show nothing until it is ready.
            fallback={null}
          >
            <SignedInStaff />
          </Suspense>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="flex-1 bg-night focus:outline-none">
        {children}
      </main>
    </>
  );
}
