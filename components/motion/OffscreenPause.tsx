"use client";

import { useEffect } from "react";
import { whenIdle } from "./idle";

/**
 * Pauses a section's never-ending decorative motion while it is off screen (mobile brief Stage 8).
 * The homepage hero's network of points runs SVG animations (the travelling points) and CSS
 * animations (breathing points, drifting glows) forever; even scrolled far below, they made the
 * browser restyle, lay out and repaint the page about 60 times a second — battery and CPU a phone
 * spends on nothing visible. Here the SVG timeline and the infinite CSS animations pause as soon
 * as the section leaves the viewport and resume when it returns.
 *
 * Uses the SVG and Web Animations APIs only (no attributes or classes change, so no hydration
 * mismatch) and leaves finite animations — entrances, parallax — alone.
 */
export function OffscreenPause({ selector }: { selector: string }) {
  useEffect(
    () =>
      whenIdle(() => {
        const section = document.querySelector(selector);
        if (!section) return;

        const loops = () =>
          section
            .getAnimations({ subtree: true })
            .filter(
              (a) =>
                a instanceof CSSAnimation && a.effect?.getComputedTiming().iterations === Infinity,
            );
        const svgs = () => Array.from(section.querySelectorAll("svg"));

        const io = new IntersectionObserver(([entry]) => {
          if (entry.isIntersecting) {
            svgs().forEach((svg) => svg.unpauseAnimations());
            loops().forEach((a) => a.play());
          } else {
            svgs().forEach((svg) => svg.pauseAnimations());
            loops().forEach((a) => a.pause());
          }
        });
        io.observe(section);
        return () => {
          io.disconnect();
          svgs().forEach((svg) => svg.unpauseAnimations());
          loops().forEach((a) => a.play());
        };
      }),
    [selector],
  );
  return null;
}
