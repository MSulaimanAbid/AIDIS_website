/**
 * @file Product analytics (PostHog, cookieless). Browser-only; nothing here runs on the server.
 *
 * What it does: records a small fixed set of events, queues them until PostHog
 * has loaded, and strips URLs and referrers down to non-identifying parts.
 *
 * Why it exists: the studio needs to know which services and demos interest
 * visitors without tracking people.
 *
 * Privacy rules (roadmap analytics spec):
 *  - Only these four events plus page views. Properties are limited to a service or demo slug.
 *  - Cookieless mode: no cookies, no local or session storage, no cross-visit identity.
 *  - No autocapture, session recording, heatmaps, surveys or remote code; nothing a visitor types.
 *  - URLs lose their query string except approved campaign tags (utm_*); referrers keep only the domain.
 *  - Automated browsers (tests, performance runs) and Do Not Track send nothing.
 */

/** The only events the site sends, each with its allowed properties. */
export type AnalyticsEvent =
  | { name: "service_view"; service: string }
  | { name: "demo_open"; demo: string }
  | { name: "contact_start" }
  | { name: "inquiry_created"; service: string };

/** The one PostHog method this file uses, so the library can load lazily. */
type PostHogLike = { capture: (event: string, properties?: Record<string, unknown>) => void };

// PostHog once loaded, and events recorded before that.
let client: PostHogLike | null = null;
let queue: AnalyticsEvent[] = [];

// Public project token; when it is missing analytics is simply off.
const key = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;

/**
 * Says whether analytics may run in this browser.
 *
 * Input: none. Output: true only in a browser, with a token set, and not under automation.
 *
 * Why: keeps server rendering, local setups without a token, and automated
 * browsers (tests, Lighthouse) from sending anything.
 */
export function analyticsAvailable(): boolean {
  return typeof window !== "undefined" && !!key && !navigator.webdriver;
}

/**
 * Records an event; queued until PostHog has loaded, dropped when analytics is off.
 *
 * Input: `event`, one of the allowed AnalyticsEvent shapes.
 * Output: none.
 *
 * Why: components can call this at any time without waiting for PostHog.
 */
export function track(event: AnalyticsEvent): void {
  if (!analyticsAvailable()) return;
  if (!client) {
    // Cap the queue so a page where PostHog never loads cannot grow it forever.
    if (queue.length < 50) queue.push(event);
    return;
  }
  // The event name is sent separately; the rest become its properties.
  const { name, ...properties } = event;
  client.capture(name, properties);
}

/**
 * Keeps only utm_* query parameters; drops fragments.
 *
 * Input: `raw`, a property value that may be a URL string.
 * Output: the cleaned URL string; non-strings unchanged; undefined if the
 * string is not a valid absolute URL.
 *
 * Why: query strings and fragments can carry personal data; campaign tags are
 * the only part worth keeping.
 */
export function sanitizeUrl(raw: unknown): unknown {
  if (typeof raw !== "string") return raw;
  try {
    const url = new URL(raw);
    const kept = new URLSearchParams();
    url.searchParams.forEach((value, name) => {
      if (name.startsWith("utm_")) kept.set(name, value);
    });
    url.search = kept.toString();
    url.hash = "";
    return url.toString();
  } catch {
    // Not a parseable URL: drop it rather than risk sending something unexpected.
    return undefined;
  }
}

/** PostHog event properties that hold URLs and must be cleaned before sending. */
const URL_PROPERTIES = ["$current_url", "$pathname", "$prev_pageview_pathname"];

/**
 * Loads PostHog once (lazily, so it never competes with page rendering) and flushes the queue.
 *
 * Input: none.
 * Output: a promise that resolves once PostHog is set up (or at once if it is
 * already loaded or analytics is off).
 *
 * Why: the library is only downloaded when needed, configured with every
 * privacy option above, and then sends the events queued so far.
 */
export async function loadAnalytics(): Promise<void> {
  if (client || !analyticsAvailable()) return;
  // Dynamic import keeps PostHog out of the main bundle.
  const { default: posthog } = await import("posthog-js");
  posthog.init(key!, {
    api_host: "/ingest", // proxied by next.config.ts rewrites: same origin, CSP stays 'self'
    ui_host: "https://us.posthog.com",
    // PostHog's recommended defaults snapshot; every privacy setting below overrides it.
    defaults: "2026-08-30",
    cookieless_mode: "always",
    respect_dnt: true,
    capture_pageview: "history_change",
    capture_pageleave: false,
    autocapture: false,
    rageclick: false,
    capture_dead_clicks: false,
    capture_heatmaps: false,
    capture_exceptions: false,
    capture_performance: false,
    disable_session_recording: true,
    disable_surveys: true,
    disable_product_tours: true,
    disable_conversations: true,
    disable_web_experiments: true,
    disable_external_dependency_loading: true,
    advanced_disable_flags: true,
    person_profiles: "never",
    save_referrer: false,
    /**
     * Last-chance filter run on every event before it leaves the browser.
     *
     * Input: `event`, the PostHog event (or null). Output: the cleaned event, or null to drop it.
     * Why: cleans URL properties and cuts the referrer down to its origin (domain only).
     */
    before_send: (event) => {
      if (!event) return null;
      const p = event.properties;
      for (const name of URL_PROPERTIES) if (name in p) p[name] = sanitizeUrl(p[name]);
      if (typeof p.$referrer === "string" && p.$referrer.startsWith("http")) {
        try {
          p.$referrer = new URL(p.$referrer).origin;
        } catch {
          delete p.$referrer;
        }
      }
      return event;
    },
  });
  client = posthog;
  // Send what was queued before loading; swap first so nothing is sent twice.
  const pending = queue;
  queue = [];
  pending.forEach(track);
}
