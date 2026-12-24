"use client";

import "./intro.css";
import Image from "next/image";
import { useEffect, useRef } from "react";
import { site } from "@/lib/site";
import mark from "@/public/brand/aidis-mark-white.png";

/*
 * Opening animation for the homepage (first full load per tab only — see INTRO_BOOT_SCRIPT).
 *
 * The overlay is laid out on the page's own grid: the outline of the header's nav capsule (measured
 * from the real one) and the counter and caption on the content column's edges. Sequence:
 *   1. count 0→100 while the mark sits centred;
 *   2. counter and caption drop away, the mark flies into the header logo slot;
 *   3. the overlay fades, `intro-reveal` plays the header and hero entrance (globals.css), and the
 *      hero's own entrance (arc, network, light) replays so it happens in view.
 *
 * If the page's scripts start late (slow network or a cold dev server) the count is shortened so the
 * whole sequence still ends on time. Decorative: hidden from assistive technology, skipped by any
 * input, never shown with reduced motion or without JavaScript, and removed by CSS after 6 s even
 * if this script never runs.
 */

const COUNT_MS = 1100;
const MIN_COUNT_MS = 450;
/** Scripts later than this skip the intro (the CSS failsafe at 6 s takes over). */
const LATE_MS = 4800;
const HOLD_MS = 100;
const FLY_MS = 520;
const FADE_MS = 350;
const REVEAL_MS = 1400;

/** Runs in <head> before the body is parsed, so the overlay is up before anything paints. */
export const INTRO_BOOT_SCRIPT = `(function(){try{var d=document.documentElement,l=location;
if(l.pathname!=="/"||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
var forced=/[?&]intro=1(&|$)/.test(l.search);
if(!forced&&(navigator.webdriver||sessionStorage.getItem("aidis-intro")))return;
sessionStorage.setItem("aidis-intro","1");d.classList.add("intro");}catch(e){}})();`;

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/** Restart entrance animations that already ran unseen beneath the overlay. */
function replayEntrances() {
  document
    .querySelectorAll<HTMLElement>(
      ".animate-rise, .animate-fade, .stage-stagger > *, .reveal-line > span, .stage-arc, .hero-net, .hero-glow",
    )
    .forEach((node) =>
      node.getAnimations().forEach((a) => {
        a.cancel();
        a.play();
      }),
    );
}

export function IntroOverlay() {
  const overlay = useRef<HTMLDivElement>(null);
  const markRef = useRef<HTMLSpanElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const outline = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    const el = overlay.current;
    if (!el || !html.classList.contains("intro")) return;

    // Scripts came too late: let the CSS failsafe finish instead of starting a sequence now.
    const startedAt = performance.now();
    if (startedAt > LATE_MS) {
      html.classList.remove("intro");
      return;
    }
    // Late start: shorten the count so the sequence still ends at about the usual time.
    const countMs = Math.max(MIN_COUNT_MS, COUNT_MS - Math.max(0, startedAt - 600));

    // Trace the real nav capsule (desktop); on small screens there is none, so nothing is drawn.
    const nav = document.querySelector<HTMLElement>("nav.nav-glass");
    const box = nav?.getBoundingClientRect();
    if (outline.current && box && box.width > 0) {
      const o = outline.current.style;
      o.left = `${box.left}px`;
      o.top = `${box.top}px`;
      o.width = `${box.width}px`;
      o.height = `${box.height}px`;
      outline.current.dataset.on = "";
    }

    let raf = 0;
    let finished = false;
    const timers: number[] = [];
    const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms));
    const started = performance.now();
    const inputs = ["pointerdown", "keydown", "wheel", "touchmove"] as const;

    const setProgress = (value: number) => {
      if (count.current) count.current.textContent = String(value);
      if (bar.current) bar.current.style.transform = `scaleX(${value / 100})`;
    };

    const finish = (skipped: boolean) => {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(raf);
      inputs.forEach((t) => window.removeEventListener(t, skip, true));
      setProgress(100);
      el.dataset.state = "leaving";

      // FLIP the centred mark onto the header logo (same image, same box shape). Settle the mark's
      // own entrance first so the measured start box is its true resting size.
      const fly = skipped ? 280 : FLY_MS;
      const node = markRef.current;
      node?.getAnimations().forEach((a) => a.finish());
      const target = document.querySelector<HTMLElement>("[data-intro-target]");
      const from = node?.getBoundingClientRect();
      const to = target?.getBoundingClientRect();
      let landed: Promise<unknown> = new Promise((resolve) => later(() => resolve(null), fly));
      if (node && from && to && to.width > 0) {
        const dx = to.left + to.width / 2 - (from.left + from.width / 2);
        const dy = to.top + to.height / 2 - (from.top + from.height / 2);
        landed = node.animate(
          [
            { transform: "translate(0, 0) scale(1)" },
            { transform: `translate(${dx}px, ${dy}px) scale(${to.width / from.width})` },
          ],
          { duration: fly, easing: "cubic-bezier(0.7, 0, 0.25, 1)", fill: "forwards" },
        ).finished;
      }

      // Only once the mark has fully landed: hand over to the real header logo beneath it (the
      // flying copy disappears at once, so the two never drift apart), then fade the overlay.
      landed
        .catch(() => null)
        .then(() => {
          html.classList.remove("intro");
          html.classList.add("intro-reveal");
          el.dataset.state = "fading";
          replayEntrances();
          later(() => (el.dataset.state = "gone"), FADE_MS);
          later(() => html.classList.remove("intro-reveal"), REVEAL_MS);
        });
    };

    const skip = () => finish(true);
    inputs.forEach((t) => window.addEventListener(t, skip, { capture: true, passive: true }));

    const tick = (now: number) => {
      const t = Math.min(1, (now - started) / countMs);
      setProgress(Math.round(easeOut(t) * 100));
      if (t < 1) raf = requestAnimationFrame(tick);
      else later(() => finish(false), HOLD_MS);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      inputs.forEach((t) => window.removeEventListener(t, skip, true));
    };
  }, []);

  return (
    <div ref={overlay} className="intro-overlay" aria-hidden="true" data-state="playing">
      <div className="intro-blobs">
        <span />
        <span />
        <span />
      </div>

      {/* Outline of the header's nav capsule, drawn while the count runs. */}
      <div ref={outline} className="intro-header" />

      <span ref={markRef} className="intro-mark">
        {/* Official mark (transparent version), same box shape as the header logo. */}
        <Image src={mark} alt="" fill sizes="128px" loading="eager" className="object-contain" />
      </span>

      <div className="intro-footer container-site">
        <span ref={count} className="intro-count">
          0
        </span>
        <span className="intro-caption">
          <span>{site.fullName}</span>
          <span>{site.location}</span>
        </span>
      </div>
      <span className="intro-track">
        <span ref={bar} className="intro-bar" />
      </span>
    </div>
  );
}
