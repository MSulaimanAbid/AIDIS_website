/**
 * @file Next.js configuration: security headers, Content-Security-Policy,
 * PostHog proxy rewrites and build options.
 *
 * Why it exists: sets the site-wide security headers (stricter for the private
 * admin and API routes), proxies analytics through this origin, and turns on
 * the Next.js features the site relies on (Cache Components, Tailwind via
 * Turbopack).
 */
import type { NextConfig } from "next";
import { clerkFrontendApiHost } from "./lib/clerk-config";

/*
 * Headers are fixed at build time, so build once per environment:
 *   APP_ENV=production  → indexable, HSTS (when APP_ORIGIN is https)
 *   anything else       → whole site sends X-Robots-Tag: noindex (staging, previews, local)
 */
const isDev = process.env.NODE_ENV === "development";
const isProduction = process.env.APP_ENV === "production";
const isHttps = (process.env.APP_ORIGIN ?? "").startsWith("https://");

/*
 * Content-Security-Policy without nonces: nonces need fully dynamic rendering, which Partial
 * Prerendering (used here) cannot provide. Scripts are limited to this origin; 'unsafe-inline' is
 * required for Next's inline bootstrap scripts. Everything else is locked down.
 */
/**
 * Builds a Content-Security-Policy header value.
 *
 * Input: `extra`, optional extra sources per directive (script, connect, img, frame, worker).
 * Output: the policy string, directives separated by "; ".
 *
 * Why: public and admin pages share one base policy; the admin adds Clerk's hosts.
 */
function contentSecurityPolicy(
  extra: {
    script?: string[];
    connect?: string[];
    img?: string[];
    frame?: string[];
    worker?: string[];
  } = {},
) {
  // Joins a directive with any extra sources.
  const list = (base: string, more: string[] = []) => [base, ...more].join(" ");
  return [
    // 'unsafe-eval' only in development, where React needs it for debugging features.
    "default-src 'self'",
    list(`script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`, extra.script),
    "style-src 'self' 'unsafe-inline'",
    list("img-src 'self' data: blob:", extra.img),
    "font-src 'self'",
    list("connect-src 'self'", extra.connect),
    // frame-src and worker-src are added only when a caller needs them.
    ...(extra.frame ? [list("frame-src 'self'", extra.frame)] : []),
    ...(extra.worker ? [list("worker-src 'self'", extra.worker)] : []),
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(isHttps ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}

/** Public pages: this origin only. */
const csp = contentSecurityPolicy();

/*
 * Staff area: additionally Clerk's Frontend API (the host inside the publishable key), Clerk's avatar
 * images, and the bot-protection scripts Clerk's sign-in embeds (Clerk Protect and Cloudflare
 * Turnstile). Nothing else.
 */
const clerkHost = clerkFrontendApiHost(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);
// Without a Clerk key (e.g. local dev sign-in) the admin uses the public policy.
const adminCsp = clerkHost
  ? contentSecurityPolicy({
      script: [
        `https://${clerkHost}`,
        "https://challenges.cloudflare.com",
        "https://cdn.protect.clerk.com",
      ],
      connect: [
        `https://${clerkHost}`,
        "https://cdn.protect.clerk.com",
        "https://*.client.protect.clerk.com:*",
      ],
      img: ["https://img.clerk.com"],
      frame: ["https://challenges.cloudflare.com"],
      worker: ["blob:"],
    })
  : csp;

/* PostHog ingestion host (US cloud by default); its static assets live on the matching -assets host. */
const posthogHost = (process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com").replace(
  /\/$/,
  "",
);
// e.g. https://us.i.posthog.com → https://us-assets.i.posthog.com
const posthogAssetsHost = posthogHost.replace(/^https:\/\/([a-z]+)\.i\./, "https://$1-assets.i.");

const nextConfig: NextConfig = {
  cacheComponents: true,
  poweredByHeader: false,
  // PostHog is reached through this origin (/ingest), so the CSP stays 'self' (lib/analytics.ts).
  skipTrailingSlashRedirect: true,
  /**
   * Proxies /ingest/* to PostHog.
   *
   * Input: none. Output: the rewrite rules (static assets first, then the API).
   * Why: the browser only talks to this origin, so the CSP does not need PostHog's hosts.
   */
  async rewrites() {
    return [
      {
        source: "/ingest/static/:path*",
        destination: `${posthogAssetsHost}/static/:path*`,
      },
      { source: "/ingest/:path*", destination: `${posthogHost}/:path*` },
    ];
  },
  partialPrefetching: true,
  // Run CSS files through Tailwind's Turbopack loader.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  /**
   * Response headers per route.
   *
   * Input: none. Output: header rules for all pages, the admin area and the API.
   * Why: every page gets the security headers; admin and API responses are
   * also never cached or indexed, and the admin gets the Clerk-aware CSP.
   */
  async headers() {
    const security = [
      { key: "Content-Security-Policy", value: csp },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
      // HSTS only on a real HTTPS production site; noindex everywhere else.
      ...(isProduction && isHttps
        ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }]
        : []),
      ...(isProduction ? [] : [{ key: "X-Robots-Tag", value: "noindex, nofollow" }]),
    ];
    // Private inbox and API responses are never cached or indexed.
    const privateHeaders = [
      { key: "Cache-Control", value: "no-store" },
      { key: "X-Robots-Tag", value: "noindex, nofollow" },
    ];
    // Later entries override earlier ones for the same header key.
    const adminHeaders = [...privateHeaders, { key: "Content-Security-Policy", value: adminCsp }];
    return [
      { source: "/:path*", headers: security },
      { source: "/admin", headers: adminHeaders },
      { source: "/admin/:path*", headers: adminHeaders },
      { source: "/api/:path*", headers: privateHeaders },
    ];
  },
};

export default nextConfig;
