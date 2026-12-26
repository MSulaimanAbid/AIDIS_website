/**
 * @file Clerk (staff sign-in) switches.
 *
 * What it does: says whether Clerk is turned on and works out the Clerk
 * Frontend API host from the publishable key.
 *
 * Why it exists: kept free of `server-only` so proxy.ts and next.config.ts can
 * use it. Clerk is on when both keys are present. CLERK_DISABLED=true turns it
 * off in development so the automated tests run against the development
 * sign-in only (the env schema refuses it elsewhere).
 */

/**
 * Reports whether Clerk sign-in should be used.
 *
 * Input: none; reads CLERK_DISABLED, CLERK_SECRET_KEY and
 * NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY from the environment.
 * Output: true when Clerk is not disabled and both keys are set.
 *
 * Why: lets the site run (and tests pass) without Clerk keys, falling back to
 * the development sign-in.
 */
export function clerkEnabled(): boolean {
  return (
    process.env.CLERK_DISABLED !== "true" &&
    !!process.env.CLERK_SECRET_KEY &&
    !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
  );
}

/**
 * Host of the Clerk Frontend API, decoded from the publishable key (pk_<env>_<base64 "host$">).
 *
 * Input: `publishableKey`, the Clerk publishable key, or undefined.
 * Output: the host name (e.g. "clerk.example.com"), or undefined if the key is
 * missing or does not decode to a plain host name.
 *
 * Why: used to allow exactly that host in the admin Content-Security-Policy.
 */
export function clerkFrontendApiHost(publishableKey: string | undefined): string | undefined {
  // The third "_"-separated part is the base64-encoded host.
  const encoded = publishableKey?.split("_")[2];
  if (!encoded) return undefined;
  // Decode and drop the trailing "$" marker Clerk adds.
  const host = Buffer.from(encoded, "base64").toString("utf8").replace(/\$$/, "");
  // Only accept a plain host name so nothing odd can be injected into the CSP header.
  return /^[a-z0-9.-]+$/i.test(host) ? host : undefined;
}
