"use client";

import { useEffect } from "react";
import { whenIdle } from "./idle";

/** Largest pull (px) a magnetic button moves toward the pointer, horizontally and vertically. */
const PULL_X = 6;
const PULL_Y = 4;

/*
 * Desktop pointer effects (desktop premium brief, Stage 2), from one delegated listener:
 *   - `data-magnetic` buttons lean up to 6px toward the pointer while it is over them and ease
 *     back when it leaves (globals.css "Magnetic buttons"). Off for reduced motion.
 *   - Linked cards (`.card-glow`) get a soft light that follows the pointer inside them; the
 *     position goes to CSS variables, the light itself is CSS (globals.css .card-glow).
 * Only for a fine pointer that can hover (mouse or trackpad); touch screens never run it. Pointer
 * moves are batched to one update per frame, and no React state changes, so nothing re-renders.
 *
 * Values go into two rules of a stylesheet this script owns (`.card-glow:hover` and
 * `[data-magnetic]:hover`), which only ever match the element under the pointer. Nothing is
 * written to an element's `style` attribute: a section can hydrate after the pointer has moved
 * over it, and an attribute React didn't render would be a hydration mismatch.
 */
export function PointerEffects() {
  // Starts once the browser is idle after hydration (idle.ts).
  useEffect(
    () =>
      whenIdle(() => {
        const fine = matchMedia("(hover: hover) and (pointer: fine)");
        const still = matchMedia("(prefers-reduced-motion: reduce)");
        // Created on the first mouse move, not at startup: adding a stylesheet restyles the whole page,
        // which would land in the hydration task (and touch screens never need it).
        let sheet: CSSStyleSheet | null = null;
        let spot: CSSStyleDeclaration | null = null;
        let pull: CSSStyleDeclaration | null = null;
        const install = () => {
          sheet = new CSSStyleSheet();
          sheet.replaceSync(".card-glow:hover {}\n[data-magnetic]:hover {}");
          document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
          spot = (sheet.cssRules[0] as CSSStyleRule).style;
          pull = (sheet.cssRules[1] as CSSStyleRule).style;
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
          if (!spot || !pull) install();
          if (!spot || !pull) return;

          const card = e.target.closest<HTMLElement>(".card-glow");
          if (card) {
            const r = card.getBoundingClientRect();
            spot.setProperty("--mx", `${Math.round(e.clientX - r.left)}px`);
            spot.setProperty("--my", `${Math.round(e.clientY - r.top)}px`);
          }

          const next = still.matches ? null : e.target.closest<HTMLElement>("[data-magnetic]");
          if (next !== magnet) release();
          if (!next) return;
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
