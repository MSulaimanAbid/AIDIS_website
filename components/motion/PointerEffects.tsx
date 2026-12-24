"use client";

import { useEffect } from "react";
import { whenIdle } from "./idle";

/** Largest pull (px) a magnetic button moves toward the pointer, horizontally and vertically. */
const PULL_X = 6;
const PULL_Y = 4;

/*
 * Magnetic buttons (desktop pointer only): `data-magnetic` buttons (the homepage's primary action
 * and the header's contact action) lean up to 6 × 4px toward the pointer while it is over them and
 * ease back when it leaves (globals.css "Magnetic buttons"). Off for reduced motion and on touch
 * screens. Pointer moves are batched to one update per frame, and no React state changes.
 *
 * The value goes into one rule of a stylesheet this script owns (`[data-magnetic]:hover`), which
 * only ever matches the element under the pointer. Nothing is written to an element's `style`
 * attribute: a section can hydrate after the pointer has moved over it, and an attribute React
 * didn't render would be a hydration mismatch.
 */
export function PointerEffects() {
  // Starts once the browser is idle after hydration (idle.ts).
  useEffect(
    () =>
      whenIdle(() => {
        const fine = matchMedia("(hover: hover) and (pointer: fine)");
        const still = matchMedia("(prefers-reduced-motion: reduce)");
        // Created on the first mouse move, not at startup: adding a stylesheet restyles the whole
        // page, which would land in the hydration task (and touch screens never need it).
        let sheet: CSSStyleSheet | null = null;
        let pull: CSSStyleDeclaration | null = null;
        const install = () => {
          sheet = new CSSStyleSheet();
          sheet.replaceSync("[data-magnetic]:hover {}");
          document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
          pull = (sheet.cssRules[0] as CSSStyleRule).style;
        };
        let magnet: HTMLElement | null = null;
        let last: PointerEvent | null = null;
        let frame = 0;

        const release = () => {
          magnet = null;
          pull?.removeProperty("transform");
        };

        const update = () => {
          frame = 0;
          const e = last;
          if (!e || !(e.target instanceof Element)) return;
          const next = still.matches ? null : e.target.closest<HTMLElement>("[data-magnetic]");
          if (next !== magnet) release();
          if (!next) return;
          if (!pull) install();
          if (!pull) return;
          magnet = next;
          // The button's own box, without the pull already applied.
          const r = next.getBoundingClientRect();
          const m = new DOMMatrixReadOnly(getComputedStyle(next).transform);
          const cx = r.left - m.m41 + r.width / 2;
          const cy = r.top - m.m42 + r.height / 2;
          const dx = Math.max(-1, Math.min(1, (e.clientX - cx) / (r.width / 2)));
          const dy = Math.max(-1, Math.min(1, (e.clientY - cy) / (r.height / 2)));
          pull.setProperty(
            "transform",
            `translate3d(${(dx * PULL_X).toFixed(2)}px, ${(dy * PULL_Y).toFixed(2)}px, 0)`,
          );
        };

        const onMove = (e: PointerEvent) => {
          if (e.pointerType !== "mouse" || !fine.matches) return;
          last = e;
          if (!frame) frame = requestAnimationFrame(update);
        };
        const onLeave = () => {
          last = null;
          release();
        };

        document.addEventListener("pointermove", onMove, { passive: true });
        document.documentElement.addEventListener("pointerleave", onLeave);
        window.addEventListener("blur", onLeave);
        return () => {
          cancelAnimationFrame(frame);
          document.removeEventListener("pointermove", onMove);
          document.documentElement.removeEventListener("pointerleave", onLeave);
          window.removeEventListener("blur", onLeave);
          if (sheet)
            document.adoptedStyleSheets = document.adoptedStyleSheets.filter((s) => s !== sheet);
        };
      }),
    [],
  );
  return null;
}
