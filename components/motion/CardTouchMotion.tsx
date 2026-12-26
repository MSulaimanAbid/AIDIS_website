/**
 * @file Plays the featured cards' hover animation on touch screens as they scroll into view.
 *
 * Why it exists: phones and tablets cannot hover, so without this their visitors would never see
 * the cards' preview motion.
 */
"use client";

import { useEffect } from "react";

/**
 * Touch-screen stand-in for the featured cards' hover motion (globals.css "Featured project
 * cards"). On devices without hover, a card gets `data-active` while most of it is on screen and
 * loses it once it has left the viewport, so its preview animates each time it scrolls into view.
 * Does nothing with a mouse (hover covers it) or with reduced motion.
 *
 * Input: `selector`, the CSS selector for the cards (default ".card-featured").
 * Output: null (renders nothing; it only sets attributes on the cards).
 *
 * Why: gives touch visitors the same feedback hover gives mouse visitors.
 */
export function CardTouchMotion({ selector = ".card-featured" }: { selector?: string }) {
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const touch = window.matchMedia("(hover: none)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!touch.matches || reduced.matches) return;

    const cards = document.querySelectorAll<HTMLElement>(selector);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const el = e.target as HTMLElement;
          // On at 60% visible; off only once fully gone, so it does not flicker near the edge.
          if (e.intersectionRatio >= 0.6) el.setAttribute("data-active", "");
          else if (!e.isIntersecting) el.removeAttribute("data-active");
        }
      },
      { threshold: [0, 0.6] },
    );
    cards.forEach((c) => io.observe(c));
    return () => {
      io.disconnect();
      cards.forEach((c) => c.removeAttribute("data-active"));
    };
  }, [selector]);

  return null;
}
