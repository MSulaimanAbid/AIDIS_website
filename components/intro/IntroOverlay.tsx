"use client";

import "./intro.css";
import Image from "next/image";
import { useEffect, useRef } from "react";
import { site } from "@/lib/site";
import mark from "@/public/brand/aidis-mark-white.png";

/*
 * Opening animation (second concept video; homepage, once per tab — see intro-boot.ts):
 *   1. a full-screen dark screen with the AIDIS logo in the centre and a pixel loading bar below
 *      it, filling 0→100% (pure CSS, so it runs from the first paint);
 *   2. when the bar is full, the name, bar and caption step away and the same logo shrinks and
 *      glides from the centre to the header logo's exact position (measured, not guessed);
 *   3. the dark screen fades during the flight, revealing the homepage, and the moment the logo
 *      lands the header's own logo takes its place, so the hand-over cannot be seen.
 * Decorative: hidden from assistive technology. Skip intro, Escape or any click jump to the end.
 * Never shown with reduced motion or without JavaScript, and hidden by CSS after 6s regardless.
 */

/** Bar delay + fill (intro.css `intro-load`) and a short hold at 100%. */
const LOAD_MS = 150 + 1200 + 160;
const FLY_MS = 680;
/** Scripts that start later than this skip straight to the page (the CSS failsafe is at 6s). */
const LATE_MS = 4600;

export function IntroOverlay() {
  const overlay = useRef<HTMLDivElement>(null);
  const logo = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    const el = overlay.current;
    const markEl = logo.current;
    if (!el || !markEl || !html.classList.contains("intro")) return;

    let done = false;
    let flying = false;
    const timers: number[] = [];
    const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms));

    const finish = () => {
      if (done) return;
      done = true;
      timers.forEach((t) => window.clearTimeout(t));
      html.classList.remove("intro");
      el.removeAttribute("data-state");
      markEl.getAnimations().forEach((a) => a.cancel());
      removeListeners();
    };

    const fly = (fast = false) => {
      if (flying || done) return;
      flying = true;
      const target = document.querySelector<HTMLElement>("[data-intro-target]");
      const from = markEl.getBoundingClientRect();
      const to = target?.getBoundingClientRect();
      if (!to || !to.width || !from.width) {
        finish();
        return;
      }
      const duration = fast ? 220 : FLY_MS;
      // The overlay keeps the screen while html.intro is removed, so the page lays out normally.
      el.setAttribute("data-state", "flying");
      html.classList.remove("intro");
      target!.style.opacity = "0";
      const dx = to.left - from.left;
      const dy = to.top - from.top;
      const scale = to.width / from.width;
      markEl
        .animate(
          [
            { transform: "translate(0, 0) scale(1)" },
            { transform: `translate(${dx}px, ${dy}px) scale(${scale})` },
          ],
          { duration, easing: "cubic-bezier(0.65, 0, 0.35, 1)", fill: "forwards" },
        )
        .finished.then(() => {
          target!.style.opacity = "";
          finish();
        }, finish);
      later(() => el.setAttribute("data-state", "fading"), fast ? 0 : FLY_MS * 0.35);
    };

    const skip = () => fly(true);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") skip();
    };
    const removeListeners = () => {
      el.removeEventListener("pointerdown", skip);
      window.removeEventListener("keydown", onKey);
    };
    el.addEventListener("pointerdown", skip);
    window.addEventListener("keydown", onKey);
    // Skipping works from here on (before hydration a press simply lets the sequence run).
    el.setAttribute("data-ready", "");

    const now = performance.now();
    if (now > LATE_MS) finish();
    else later(() => fly(), Math.max(0, LOAD_MS - now));

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      removeListeners();
    };
  }, []);

  return (
    <div ref={overlay} className="intro-overlay" aria-hidden="true">
      <div className="intro-screen screen-grid" />
      <div className="intro-stack">
        <span ref={logo} className="intro-mark">
          <Image src={mark} alt="" fill sizes="112px" preload className="object-contain" />
        </span>
        <div className="intro-meta">
          <p className="font-display text-3xl tracking-wide uppercase [text-shadow:3px_3px_0_var(--color-rule)]">
            {site.name}
          </p>
          <p className="pixel text-pixel text-lavender">{site.fullName}</p>
          <span className="intro-bar mt-3">
            <span className="intro-bar-fill" />
          </span>
          <p className="pixel text-pixel text-faint">
            Loading <span className="intro-pct" />
          </p>
        </div>
      </div>
      {/* The overlay is hidden from assistive tech; a pointer or key press anywhere also skips. */}
      <button
        type="button"
        tabIndex={-1}
        className="intro-skip min-h-11 px-3 pixel text-pixel text-muted hover:text-ink"
      >
        Skip intro
      </button>
    </div>
  );
}
