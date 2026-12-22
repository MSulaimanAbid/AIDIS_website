/*
 * Clerk (staff sign-in) switches. Kept free of `server-only` so proxy.ts and next.config.ts can use it.
 *
 * Clerk is on when both keys are present. CLERK_DISABLED=true turns it off in development so the
 * automated tests run against the development sign-in only (the env schema refuses it elsewhere).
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
 * Used to allow exactly that host in the admin Content-Security-Policy.
 */
export function clerkFrontendApiHost(publishableKey: string | undefined): string | undefined {
  const encoded = publishableKey?.split("_")[2];
  if (!encoded) return undefined;
  const host = Buffer.from(encoded, "base64").toString("utf8").replace(/\$$/, "");
  return /^[a-z0-9.-]+$/i.test(host) ? host : undefined;
}
