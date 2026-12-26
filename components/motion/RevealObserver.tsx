/**
 * @file Scroll reveal: elements marked `data-reveal` fade in and rise as they enter the viewport.
 *
 * What it does: exports a <head> boot script (REVEAL_BOOT_SCRIPT) that prepares the reveal before
 * first paint, and a client component (RevealObserver) that watches the page after hydration.
 *
 * Why it exists: one consistent entrance motion for the whole site that never hides content when
 * scripts fail, are slow, or the visitor prefers reduced motion.
 */
"use client";

import { useEffect } from "react";

/*
 * Scroll reveal (globals.css "Scroll reveal"), one movement for the whole site: elements marked
 * `data-reveal` fade in and rise 8px (450ms) the first time they enter the viewport;
 * `data-reveal="stagger"` does the same for its children, 60ms apart (at most six steps). Chart
 * bars inside grow once from their baseline. Content is never hidden unless all hold:
 *   - the visitor has not asked for reduced motion;
 *   - the <head> script below added `reveal-ready` before first paint;
 *   - this component mounts within 4 s (otherwise the script removes `reveal-ready` again).
 * Automated browsers skip it (like the opening animation) unless the URL has `?motion=1`.
 *
 * Reveals run through the Web Animations API with `fill: "forwards"`, so React-owned attributes
 * are never touched (no hydration mismatches, even for sections that hydrate later).
 *
 * The reveal itself lives in the <head> script (`window.__aidisReveal`) so that on phones and
 * tablets, sections already on screen can start as soon as the HTML is parsed instead of waiting
 * for hydration (on a slow phone that wait held back the page's largest text by 1–2 s).
 */

/** Plays the reveal on one element (once). */
type RevealFn = (el: Element) => void;

// The boot script shares its reveal function with the component through this window property.
declare global {
  interface Window {
    __aidisReveal?: RevealFn;
  }
}

/*
 * Serialised into the <head> (`bootReveal.toString()`), so it must be self-contained: no outside
 * references, and only syntax every supported browser runs as-is (no object spread).
 */
/**
 * The boot script body, run in <head> before first paint.
 *
 * Input: none.
 * Output: nothing (adds `reveal-ready` to <html> and sets `window.__aidisReveal`).
 *
 * Why: CSS hides `data-reveal` content only once `reveal-ready` is set, so deciding here, early,
 * avoids a flash of content that then disappears. On small screens it also starts revealing
 * sections while the HTML is still streaming in.
 */
function bootReveal() {
  try {
    const d = document.documentElement;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Test browsers skip the reveal unless the URL opts in with ?motion=1.
    if (navigator.webdriver && !/[?&]motion=1(&|$)/.test(location.search)) return;
    d.classList.add("reveal-ready");
    // Failsafe: if the component has not mounted (`reveal-live`) within 4s, show everything.
    setTimeout(function () {
      if (!d.classList.contains("reveal-live")) d.classList.remove("reveal-ready");
    }, 4000);

    // Fades start from 0.01, not 0 (invisible either way): Chrome only counts text and images for
    // Largest Contentful Paint if they are first painted above zero opacity, so a section that
    // fades in on load would otherwise report its LCP at the next unrelated repaint, seconds late.
    const FROM = 0.01;
    const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
    // Fade in while rising 0.5rem (8px).
    const RISE = [
      { opacity: FROM, translate: "0 0.5rem" },
      { opacity: 1, translate: "0 0" },
    ];
    // Elements already revealed, so each plays only once.
    const done = new WeakSet<Element>();
    /**
     * Animation options for one reveal.
     * Input: `delay`, the start delay in ms. Output: the options object.
     * Why: every reveal shares the same duration, easing and fill.
     */
    const opts = function (delay: number): KeyframeAnimationOptions {
      return { duration: 450, delay: delay, easing: EASE, fill: "forwards" };
    };

    /**
     * Reveals one element (and grows its chart bars).
     *
     * Input: `el`, an element marked `data-reveal`.
     * Output: nothing.
     *
     * Why: the single reveal used by both the early observer here and RevealObserver later.
     */
    const reveal = function (el: Element) {
      if (done.has(el)) return;
      done.add(el);
      // Chart bars in illustrations grow from their baseline, one after another (globals.css
      // "Chart bars"). Bars in a first screen grow through CSS instead.
      el.querySelectorAll<HTMLElement>("[data-grow]").forEach(function (bar, i) {
        if (bar.closest(".animate-rise")) return;
        // data-grow="y" grows upward (scale y from 0); otherwise it grows sideways.
        const from = bar.dataset.grow === "y" ? "1 0" : "0 1";
        bar.animate([{ scale: from }, { scale: "1 1" }], {
          duration: 700,
          delay: 200 + Math.min(i, 8) * 60,
          easing: EASE,
          fill: "both",
        });
      });
      if (el.getAttribute("data-reveal") !== "stagger") {
        el.animate(RISE, opts(0));
        return;
      }
      // Stagger: each child rises 60ms after the previous one, capped at six steps.
      Array.prototype.forEach.call(el.children, function (child: Element, i: number) {
        child.animate(RISE, opts(Math.min(i, 5) * 60));
      });
    };
    window.__aidisReveal = reveal;

    // Phones and tablets: sections are watched as the HTML streams in, so the ones on screen reveal
    // on the next frame rather than after hydration. Desktop keeps waiting for the observer.
    // RevealObserver takes over once mounted (reveal() runs once per element either way).
    if (!matchMedia("(width < 64rem)").matches) return;
    const early = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          early.unobserve(entry.target);
          reveal(entry.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0 },
    );
    // Watch for reveal elements as the parser adds them to the document.
    const parsed = new MutationObserver(function (records) {
      records.forEach(function (record) {
        record.addedNodes.forEach(function (node) {
          if (!(node instanceof Element)) return;
          if (node.matches("[data-reveal]")) early.observe(node);
          node.querySelectorAll("[data-reveal]").forEach(function (el) {
            early.observe(el);
          });
        });
      });
    });
    parsed.observe(d, { childList: true, subtree: true });
    // Once the HTML is complete, RevealObserver (after hydration) watches new content. `early` keeps
    // running: its first report can arrive after `load` on a fast page, and reveal() runs once anyway.
    window.addEventListener("load", function () {
      parsed.disconnect();
    });
  } catch {}
}

/** The boot script as a string, for the root layout to inline in <head>. */
export const REVEAL_BOOT_SCRIPT = `(${bootReveal.toString()})();`;

/**
 * Watches the page for `data-reveal` elements after hydration and reveals each on entry.
 *
 * Input: none (no props).
 * Output: null (renders nothing).
 *
 * Why: takes over from the boot script, covers desktop, and picks up sections added later by
 * client navigation or streaming. It also sets `reveal-live` so the 4s failsafe does not fire.
 */
export function RevealObserver() {
  useEffect(() => {
    const root = document.documentElement;
    const reveal = window.__aidisReveal;
    // The boot script decided not to reveal (reduced motion, test browser, or the failsafe fired).
    if (!reveal || !root.classList.contains("reveal-ready")) return;
    root.classList.add("reveal-live");

    // Elements already being observed, so none is observed twice.
    const seen = new WeakSet<Element>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          io.unobserve(entry.target);
          reveal(entry.target);
        }
      },
      // Threshold 0 so even very tall sections reveal; the margin waits until it is in view.
      { rootMargin: "0px 0px -8% 0px", threshold: 0 },
    );
    /** Starts observing one element once. Input: `el`. Output: nothing. */
    const observe = (el: Element) => {
      if (seen.has(el)) return;
      seen.add(el);
      io.observe(el);
    };
    /** Observes every reveal element inside `scope`. Input: `scope`. Output: nothing. */
    const watch = (scope: ParentNode) => scope.querySelectorAll("[data-reveal]").forEach(observe);
    watch(document);

    // Client navigation and streamed content add new sections after mount.
    const mo = new MutationObserver((records) => {
      for (const r of records) {
        r.addedNodes.forEach((node) => {
          if (!(node instanceof Element)) return;
          if (node.matches("[data-reveal]")) observe(node);
          watch(node);
        });
      }
    });
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, []);

  return null;
}
