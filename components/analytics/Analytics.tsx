/**
 * @file Public-site analytics wiring (rendered only by the public layout, never in /admin).
 *
 * What it does:
 *  - loads the analytics library when the browser is idle, so it never slows the first paint;
 *  - service_view: on every visit to /services/<slug>;
 *  - demo_open: first interaction (click, tap, focus, change) inside an element with data-demo;
 *  - contact_start: first interaction inside an element with data-analytics="contact-form".
 * inquiry_created is sent by the inquiry form itself after the server confirms the record.
 *
 * Why it exists: it keeps tracking in one invisible component instead of
 * spreading event code across every page and demo.
 */
"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { analyticsAvailable, loadAnalytics, track } from "@/lib/analytics";

/**
 * Invisible component that sets up page and interaction tracking.
 *
 * Input: none (reads the current path from the router).
 * Output: renders nothing (`null`); it only registers effects.
 *
 * Why: analytics must be loaded lazily and the key events (service views,
 * demo opens, contact starts) must be sent once per page view.
 */
export function Analytics() {
  const pathname = usePathname();

  // Load the analytics script once, when the browser is idle (or after 2s as a fallback).
  useEffect(() => {
    if (!analyticsAvailable()) return;
    // Input: none. Output: nothing. Why: starts loading the analytics script (fire and forget).
    const start = () => void loadAnalytics();
    if ("requestIdleCallback" in window) {
      // Wait for idle time, but no longer than 4s so analytics still starts on busy pages.
      const id = window.requestIdleCallback(start, { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    // Browsers without requestIdleCallback (e.g. Safari) just wait 2s.
    const id = setTimeout(start, 2000);
    return () => clearTimeout(id);
  }, []);

  // Send service_view whenever the visitor lands on a single service page.
  useEffect(() => {
    const match = /^\/services\/([a-z0-9-]+)$/.exec(pathname);
    if (match) track({ name: "service_view", service: match[1] });
  }, [pathname]);

  // Listen for the first interaction with each demo and with the contact form on this page.
  useEffect(() => {
    if (!analyticsAvailable()) return;
    const seen = new Set<string>(); // once per demo / form per page view
    /**
     * Handles any pointer, focus or change event on the page.
     *
     * Input: `event`, the DOM event (captured at the document).
     * Output: none; may send demo_open and/or contact_start.
     *
     * Why: one document-level listener covers every demo and form without
     * each one needing its own tracking code.
     */
    const onInteract = (event: Event) => {
      if (!(event.target instanceof Element)) return;
      // Find the nearest demo container the event happened inside, if any.
      const demo = event.target.closest<HTMLElement>("[data-demo]")?.dataset.demo;
      if (demo && !seen.has(`demo:${demo}`)) {
        seen.add(`demo:${demo}`);
        track({ name: "demo_open", demo });
      }
      if (event.target.closest('[data-analytics="contact-form"]') && !seen.has("contact")) {
        seen.add("contact");
        track({ name: "contact_start" });
      }
    };
    // Capture phase so the event is seen even if a component stops it from bubbling.
    const types = ["pointerdown", "focusin", "change"] as const;
    types.forEach((t) => document.addEventListener(t, onInteract, { capture: true }));
    return () =>
      types.forEach((t) => document.removeEventListener(t, onInteract, { capture: true }));
  }, [pathname]); // Re-run per path so "seen" resets for each page view.

  return null;
}
