"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { analyticsAvailable, loadAnalytics, track } from "@/lib/analytics";

/*
 * Public-site analytics wiring (rendered only by the public layout, never in /admin).
 *  - service_view: on every visit to /services/<slug>.
 *  - demo_open: first interaction (click, tap, focus, change) inside an element with data-demo.
 *  - contact_start: first interaction inside an element with data-analytics="contact-form".
 * inquiry_created is sent by the inquiry form itself after the server confirms the record.
 */
export function Analytics() {
  const pathname = usePathname();

  useEffect(() => {
    if (!analyticsAvailable()) return;
    const start = () => void loadAnalytics();
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(start, { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(start, 2000);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    const match = /^\/services\/([a-z0-9-]+)$/.exec(pathname);
    if (match) track({ name: "service_view", service: match[1] });
  }, [pathname]);

  useEffect(() => {
    if (!analyticsAvailable()) return;
    const seen = new Set<string>(); // once per demo / form per page view
    const onInteract = (event: Event) => {
      if (!(event.target instanceof Element)) return;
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
    const types = ["pointerdown", "focusin", "change"] as const;
    types.forEach((t) => document.addEventListener(t, onInteract, { capture: true }));
    return () =>
      types.forEach((t) => document.removeEventListener(t, onInteract, { capture: true }));
  }, [pathname]);

  return null;
}
