/*
 * Product analytics (PostHog, cookieless). Browser-only; nothing here runs on the server.
 *
 * Privacy rules (roadmap analytics spec):
 *  - Only these four events plus page views. Properties are limited to a service or demo slug.
 *  - Cookieless mode: no cookies, no local or session storage, no cross-visit identity.
 *  - No autocapture, session recording, heatmaps, surveys or remote code; nothing a visitor types.
 *  - URLs lose their query string except approved campaign tags (utm_*); referrers keep only the domain.
 *  - Automated browsers (tests, performance runs) and Do Not Track send nothing.
 */

export type AnalyticsEvent =
  | { name: "service_view"; service: string }
  | { name: "demo_open"; demo: string }
  | { name: "contact_start" }
  | { name: "inquiry_created"; service: string };

type PostHogLike = { capture: (event: string, properties?: Record<string, unknown>) => void };

let client: PostHogLike | null = null;
let queue: AnalyticsEvent[] = [];

const key = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;

export function analyticsAvailable(): boolean {
  return typeof window !== "undefined" && !!key && !navigator.webdriver;
}

/** Records an event; queued until PostHog has loaded, dropped when analytics is off. */
export function track(event: AnalyticsEvent): void {
  if (!analyticsAvailable()) return;
  if (!client) {
    if (queue.length < 50) queue.push(event);
    return;
  }
  const { name, ...properties } = event;
  client.capture(name, properties);
}

/** Keeps only utm_* query parameters; drops fragments. */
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
    return undefined;
  }
}

const URL_PROPERTIES = ["$current_url", "$pathname", "$prev_pageview_pathname"];

/** Loads PostHog once (lazily, so it never competes with page rendering) and flushes the queue. */
export async function loadAnalytics(): Promise<void> {
  if (client || !analyticsAvailable()) return;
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
  const pending = queue;
  queue = [];
  pending.forEach(track);
}
