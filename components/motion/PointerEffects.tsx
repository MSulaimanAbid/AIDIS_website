/**
 * @file Magnetic buttons: `[data-magnetic]` buttons lean slightly toward a mouse pointer.
 *
 * Why it exists: a small desktop-only touch that makes the main actions feel responsive, done by
 * one shared script and a stylesheet it owns, without React state or hydration risks.
 */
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

/**
 * The magnetic-button controller, mounted once in the layout.
 *
 * Input: none (no props).
 * Output: null (renders nothing).
 *
 * Why: listens to mouse moves on the whole document and updates the pull of the button under
 * the pointer.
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
        /**
         * Adds the owned stylesheet with its single hover rule.
         * Input: none. Output: nothing (sets `sheet` and `pull`).
         * Why: `pull` is the rule's style, the one place the button offset is written.
         */
        const install = () => {
          sheet = new CSSStyleSheet();
          sheet.replaceSync("[data-magnetic]:hover {}");
          document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
          pull = (sheet.cssRules[0] as CSSStyleRule).style;
        };
        // The button currently being pulled, the latest pointer event and the pending frame.
        let magnet: HTMLElement | null = null;
        let last: PointerEvent | null = null;
        let frame = 0;

        /**
         * Lets go of the current button. Input: none. Output: nothing.
         * Why: removing the transform lets the CSS transition ease it back to rest.
         */
        const release = () => {
          magnet = null;
          pull?.removeProperty("transform");
        };

        /**
         * Per-frame update from the latest pointer event.
         *
         * Input: none (reads `last`).
         * Output: nothing.
         *
         * Why: finds the magnetic button under the pointer and sets its pull, scaled by how far
         * the pointer is from the button's centre (−1…1 on each axis).
         */
        const update = () => {
          frame = 0;
          const e = last;
          if (!e || !(e.target instanceof Element)) return;
          const next = still.matches ? null : e.target.closest<HTMLElement>("[data-magnetic]");
          // Moved to another button (or off all of them): release the old one first.
          if (next !== magnet) release();
          if (!next) return;
          if (!pull) install();
          if (!pull) return;
          magnet = next;
          // The button's own box, without the pull already applied.
          const r = next.getBoundingClientRect();
          // m41 and m42 are the current translate x and y, removed to find the resting centre.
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

        /**
         * Pointer move handler.
         * Input: `e`, the pointer event. Output: nothing.
         * Why: keeps only the latest mouse event and schedules one update per frame.
         */
        const onMove = (e: PointerEvent) => {
          if (e.pointerType !== "mouse" || !fine.matches) return;
          last = e;
          if (!frame) frame = requestAnimationFrame(update);
        };
        /**
         * Leave and blur handler. Input: none. Output: nothing.
         * Why: when the pointer leaves the page or the window loses focus, nothing should stay pulled.
         */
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
          // Remove the owned stylesheet if it was ever added.
          if (sheet)
            document.adoptedStyleSheets = document.adoptedStyleSheets.filter((s) => s !== sheet);
        };
      }),
    [],
  );
  return null;
}
