/**
 * @file The homepage opening animation (the logo intro from the second concept video).
 *
 * What it does: shows a full-screen dark overlay with the AIDIS logo and a pixel loading bar,
 * then flies the logo into the header logo's spot and hands over to the real page.
 *
 * Why it exists: it gives the first visit a branded opening. It only runs when the boot script
 * in intro-boot.ts has put the `intro` class on <html> (homepage, once per tab).
 */
"use client";

import "./intro.css";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { primaryAction, primaryNav, site } from "@/lib/site";
import mark from "@/public/brand/aidis-mark-white.png";

/*
 * Opening animation (second concept video; homepage, once per tab — see intro-boot.ts):
 *   1. a full-screen dark screen with the AIDIS logo in the centre and a pixel loading bar below
 *      it, filling 0→90% (pure CSS, so it runs from the first paint) and then holding;
 *   2. once the page is really ready (fonts, header and hero images, the page's own load event,
 *      and this script running), the bar finishes 90→100%; the other main pages are fetched in
 *      the background meanwhile, so the first click to them is instant;
 *   3. when the bar is full, the name, bar and caption step away and the same logo shrinks and
 *      glides from the centre to the header logo's exact position (measured, not guessed);
 *   4. the dark screen fades during the flight, revealing the homepage, and the moment the logo
 *      lands the header's own logo takes its place, so the hand-over cannot be seen.
 * Decorative: hidden from assistive technology. Skip intro, Escape or any click jump to the end.
 * Timing: never shorter than the CSS stage (about 1.5 s, so it never flashes) and never waits for
 * the page longer than WAIT_LIMIT_MS (about 6 s in total with the flight). Never shown with
 * reduced motion or without JavaScript, and hidden by CSS after 7s regardless.
 */

/**
 * Stage 1 of the bar: its delay + fill to 90% (intro.css `intro-load`), in milliseconds. Only a
 * fallback: normally the script waits for that CSS animation itself to end.
 */
const BAR_MS = 150 + 1200;
/** Stage 2: the 90→100% step (intro.css `intro-finish`) and a short hold at 100%. */
const FINISH_MS = 200 + 160;
/** How long the logo takes to fly from the centre to the header, in milliseconds. */
const FLY_MS = 680;
/**
 * Stop waiting for the page this long after it started loading, and finish anyway: a slow or
 * missing resource must not hold visitors on the intro (with the flight this ends near 6 s).
 */
const WAIT_LIMIT_MS = 5000;
/**
 * Scripts that start later than this skip straight to the page: the CSS failsafe (7s) is about
 * to hide the overlay anyway, and a flight would not have time to finish.
 */
const LATE_MS = 6200;
/** The main pages fetched in the background while the intro plays (the homepage is open). */
const WARM_ROUTES = [...primaryNav.map((item) => item.href), primaryAction.href].filter(
  (href) => href !== "/",
);

/**
 * Resolves once everything the first screen needs has arrived.
 *
 * Input: none (reads the document).
 * Output: a promise that resolves (never rejects) when the fonts are loaded, the header and hero
 * images are decoded and the window `load` event has fired.
 *
 * Why: revealing the page before this would show a font swap or images popping in, which is the
 * "disconnected" first impression the intro is there to hide.
 */
function pageReady(): Promise<unknown> {
  // Images in the header and in the first (hero) section of the page.
  const images = Array.from(
    document.querySelectorAll<HTMLImageElement>("header img, main section:first-of-type img"),
  );
  return Promise.all([
    document.fonts?.ready,
    // decode() waits until the image can be painted; a broken image must not block the intro.
    ...images.map((img) => img.decode().catch(() => undefined)),
    document.readyState === "complete"
      ? undefined
      : new Promise((resolve) => window.addEventListener("load", resolve, { once: true })),
  ]).catch(() => undefined);
}

/**
 * The intro overlay component.
 *
 * Input: none (no props).
 * Output: the overlay markup (dark screen, logo, name, loading bar and a skip button).
 *
 * Why: it runs the sequence (wait for the page, finish the bar, fly, fade), warms the other
 * main pages and lets visitors skip it. If the intro is
 * not active (no `intro` class) it does nothing and CSS keeps the overlay hidden.
 */
export function IntroOverlay() {
  const overlay = useRef<HTMLDivElement>(null);
  const logo = useRef<HTMLSpanElement>(null);
  const router = useRouter();

  useEffect(() => {
    const html = document.documentElement;
    const el = overlay.current;
    const markEl = logo.current;
    // Only run when the boot script decided to play the intro on this visit.
    if (!el || !markEl || !html.classList.contains("intro")) return;

    let done = false;
    let flying = false;
    // All timers are tracked so they can be cleared on finish or unmount.
    const timers: number[] = [];
    /**
     * Schedules a callback and remembers its timer id.
     *
     * Input: `fn`, the callback; `ms`, the delay in milliseconds.
     * Output: the new length of the timers list (not used).
     *
     * Why: so finish() and the cleanup can cancel every pending step at once.
     */
    const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms));

    /**
     * Ends the intro and restores the normal page.
     *
     * Input: none.
     * Output: nothing.
     *
     * Why: one safe exit for every path (normal end, skip, error, late start). The `done` flag
     * makes it run only once.
     */
    const finish = () => {
      if (done) return;
      done = true;
      timers.forEach((t) => window.clearTimeout(t));
      html.classList.remove("intro");
      el.removeAttribute("data-state");
      markEl.getAnimations().forEach((a) => a.cancel());
      removeListeners();
    };

    /**
     * Flies the centre logo to the header logo's position, then finishes.
     *
     * Input: `fast`, true when the visitor skipped (uses a short 220ms flight).
     * Output: nothing.
     *
     * Why: this is the hand-over from the intro to the page. It measures both logos so the
     * flight lands exactly on the header logo.
     */
    const fly = (fast = false) => {
      if (flying || done) return;
      flying = true;
      // The header logo marks itself with data-intro-target as the landing spot.
      const target = document.querySelector<HTMLElement>("[data-intro-target]");
      const from = markEl.getBoundingClientRect();
      const to = target?.getBoundingClientRect();
      // No target or nothing measurable: skip the flight rather than animate to a wrong place.
      if (!to || !to.width || !from.width) {
        finish();
        return;
      }
      const duration = fast ? 220 : FLY_MS;
      // The overlay keeps the screen while html.intro is removed, so the page lays out normally.
      el.setAttribute("data-state", "flying");
      html.classList.remove("intro");
      // Hide the real header logo until the flying copy lands on it.
      target!.style.opacity = "0";
      // Distance and size change from the centre logo to the header logo.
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
          // Landed: show the real header logo again and close the intro.
          target!.style.opacity = "";
          finish();
        }, finish);
      // Start fading the dark screen about a third of the way through the flight.
      later(() => el.setAttribute("data-state", "fading"), fast ? 0 : FLY_MS * 0.35);
    };

    /** Skips to the end with a quick flight. Input: none. Output: nothing. */
    const skip = () => fly(true);
    /**
     * Keyboard skip handler.
     *
     * Input: `e`, the keydown event.
     * Output: nothing.
     *
     * Why: Escape, Enter or Space let keyboard users skip the intro.
     */
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") skip();
    };
    /**
     * Removes the skip listeners.
     *
     * Input: none.
     * Output: nothing.
     *
     * Why: once the intro is over, clicks and keys must behave normally again.
     */
    const removeListeners = () => {
      el.removeEventListener("pointerdown", skip);
      window.removeEventListener("keydown", onKey);
    };
    el.addEventListener("pointerdown", skip);
    window.addEventListener("keydown", onKey);
    // Skipping works from here on (before hydration a press simply lets the sequence run).
    el.setAttribute("data-ready", "");

    // Fetch the other main pages now, while the visitor is watching the intro.
    WARM_ROUTES.forEach((href) => router.prefetch(href));

    // Set once the bar has been told to finish, so it only happens once.
    let completing = false;
    /**
     * Finishes the bar (90→100%) and then starts the flight.
     *
     * Input: none.
     * Output: nothing.
     *
     * Why: called once the page is ready (or the wait limit is reached), and never before the
     * CSS stage has reached 90%, so the bar always reads as one continuous fill.
     */
    const complete = () => {
      // Runs once: the page-ready promise and the wait limit both call it.
      if (done || flying || completing) return;
      completing = true;
      // The bar's own stage-1 animation (0→90%). It starts at first paint, which on a slow
      // device can be well after the page started loading, so wait for it rather than a clock.
      const stage1 = el
        .querySelector(".intro-bar-fill")
        ?.getAnimations()
        .find((a) => (a as CSSAnimation).animationName === "intro-load");
      const reached90 = stage1
        ? stage1.finished.then(
            () => undefined,
            () => undefined,
          )
        : new Promise<void>((resolve) => later(resolve, Math.max(0, BAR_MS - performance.now())));
      void reached90.then(() => {
        if (done || flying) return;
        el.setAttribute("data-loaded", "");
        later(() => fly(), FINISH_MS);
      });
    };

    // Time since the page started loading; the CSS bar has been filling during this time.
    const now = performance.now();
    if (now > LATE_MS) finish();
    else {
      // Whichever comes first: the page is ready, or the wait limit is reached.
      pageReady().then(complete);
      later(complete, Math.max(0, WAIT_LIMIT_MS - now));
    }

    // Cleanup on unmount: stop pending steps and remove listeners. `done` also stops a page-ready
    // promise that resolves after unmount from starting the sequence.
    return () => {
      done = true;
      timers.forEach((t) => window.clearTimeout(t));
      removeListeners();
    };
  }, [router]);

  return (
    <div ref={overlay} className="intro-overlay" aria-hidden="true">
      <div
        // Dark background with the pixel grid pattern.
        className="intro-screen screen-grid"
      />
      <div className="intro-stack">
        <span
          // The logo that later flies to the header.
          ref={logo}
          className="intro-mark"
        >
          <Image src={mark} alt="" fill sizes="112px" preload className="object-contain" />
        </span>
        <div
          // Name, full name and loading bar; these step away before the flight.
          className="intro-meta"
        >
          <p className="font-display text-3xl tracking-wide uppercase [text-shadow:3px_3px_0_var(--color-rule)]">
            {site.name}
          </p>
          <p className="pixel text-pixel text-lavender">{site.fullName}</p>
          <span className="intro-bar mt-3">
            <span className="intro-bar-fill" />
          </span>
          <p
            // The percentage after "Loading" is drawn by CSS (.intro-pct counter).
            className="pixel text-pixel text-faint"
          >
            Loading <span className="intro-pct" />
            <span className="intro-wait" />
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
