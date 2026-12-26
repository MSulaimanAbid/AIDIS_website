/**
 * @file The "app switch" page transition between the five main pages.
 *
 * What it does: when a visitor moves between Home, About, Services, Work and the inquiry page,
 * the current page shrinks into a window on a retro "AIDIS OS" desktop, the windows slide to the
 * destination, and its window zooms back up into the new live page.
 *
 * Why it exists: the client chose this transition (reference video "Option 4 · App switch"); it
 * intercepts link clicks, runs the animation and navigates behind it. DOM copying and geometry
 * helpers live in app-switch-dom.ts.
 */
"use client";

import "./app-switch.css";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { APP_SWITCH, appSwitchIndex, journeyPages, routeTransitionTypes } from "@/lib/journey";
import {
  FULL,
  headerHeight,
  measure,
  mountSnapshot,
  reducedMotion,
  slot,
  snapshotViewport,
  uncover,
  type AnimPair,
  type Geometry,
  type Snapshot,
} from "./app-switch-dom";

/*
 * App switch (retro edition; client reference video "Option 4 · App switch", 26 Dec 2026): moving
 * between Home, About, Services, Work and the inquiry page, the current page shrinks into its
 * window on an "AIDIS OS" desktop, the row of windows slides to the destination, its loading bar
 * fills, zoom outlines open out and the destination window grows back to the full page
 * (the reference runs ~1.3 s; refined to ~0.95 s).
 *
 * How it stays seamless: each window shows a copy of the real page. At the click the visible part
 * of the current page is cloned (its running animations keep their place), so the first frame is
 * identical to the screen; navigation starts at once behind the overlay, and as soon as the new
 * page has rendered its first screen is cloned into the destination window. The zoom ends exactly
 * on the live page, and the overlay fades. Everything runs on the Web Animations API, so the
 * timeline can be slowed down for inspection.
 *
 * Skipped (the route's short fade plays instead): reduced motion, modified or new-tab clicks, other
 * routes (project and service detail pages…), browser back/forward, and any click while a switch
 * runs (that one aborts the switch and navigates directly). Automated browsers skip it unless the
 * page sets `window.__AIDIS_APP_SWITCH__ = true` (like the opening animation's `?intro=1`).
 */

/*
 * Phase timings (ms), refined after the first pass (26 Dec: "smoother, less of the screens"):
 * ~0.95 s in all, the phases overlap so nothing stops between them, and the windows are larger.
 */
const SHRINK = 190;
const SLIDE = 290;
/** The loading bar and zoom outlines start during the slide, not after it. */
const LOAD_AT = 330;
const LOAD = 200;
const ZOOM = 260;
const FADE = 140;
/** Give up (navigate plainly) if the new page has not rendered by then. */
const READY_TIMEOUT = 5000;

/*
 * The shrink hands over to the slide still moving: it ends with some speed (end slope 0.25) and
 * the slide starts with some (start slope 0.375), so there is no stop between them.
 */
const EASE_SHRINK = "cubic-bezier(0.25, 0.6, 0.6, 0.9)";
const EASE_SLIDE = "cubic-bezier(0.4, 0.15, 0.3, 1)";
const EASE_ZOOM = "cubic-bezier(0.6, 0, 0.25, 1)";

/** One running switch. */
type Run = {
  // Increases with every switch, so each run is a distinct object.
  id: number;
  // Indexes into journeyPages of the page left and the page opened.
  from: number;
  to: number;
  // Destination path, with any query and hash.
  href: string;
  // Copy of the current page taken at the click.
  fromSnapshot: Snapshot;
  // Window geometry measured at the click.
  g: Geometry;
};
// Lets automated tests opt in to the switch (it is skipped in automated browsers otherwise).
declare global {
  interface Window {
    __AIDIS_APP_SWITCH__?: boolean;
  }
}

/** The mounted AppSwitch's `begin`, or null when none is mounted (set in its effect). */
let handOver: ((href: string) => boolean) | null = null;

/**
 * For links that navigate on their own (the phone menu closes first, then navigates): plays the
 * app switch to `href` if it applies and returns true; false means "navigate as usual".
 *
 * Input: `href`, the destination link.
 * Output: true if the app switch started (it navigates), false if the caller should navigate.
 *
 * Why: the phone menu cannot rely on the global click handler because it navigates later, once
 * its close animation has finished.
 */
export function startAppSwitch(href: string): boolean {
  return handOver?.(href) ?? false;
}

/**
 * The app-switch overlay and its controller, mounted once in the site layout.
 *
 * Input: none (no props).
 * Output: null when idle; during a switch, the desktop overlay with one window per main page.
 *
 * Why: owns the click interception, the navigation and the animation timeline so a switch is
 * seamless from the first frame to the hand-over to the live page.
 */
export function AppSwitch() {
  const router = useRouter();
  // Read through a ref: the timeline must not restart if the router object changes mid-switch.
  const routerRef = useRef(router);
  useEffect(() => {
    routerRef.current = router;
  }, [router]);
  const pathname = usePathname();
  // `run` renders the overlay; `runRef` is the same value for event handlers and async steps.
  const [run, setRun] = useState<Run | null>(null);
  const runRef = useRef<Run | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  // One window element and one content slot per journey page.
  const winRefs = useRef<(HTMLDivElement | null)[]>([]);
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  // Resolves true once the destination page has rendered and been copied, false to give up.
  const ready = useRef<{ promise: Promise<boolean>; resolve: (ok: boolean) => void } | null>(null);
  const counter = useRef(0);
  // The destination copy's animations paired with the live page's, to keep them in step.
  const targetPairs = useRef<AnimPair[]>([]);

  /**
   * Ends the switch and removes the overlay.
   * Input: none. Output: nothing.
   * Why: one cleanup for every ending (normal, aborted, timed out).
   */
  const finish = useCallback(() => {
    runRef.current = null;
    ready.current?.resolve(false);
    ready.current = null;
    uncover();
    delete document.documentElement.dataset.appSwitch;
    targetPairs.current = [];
    setRun(null);
  }, []);

  /**
   * Stops a running switch: the overlay fades out quickly over whatever page is now showing.
   * Input: none. Output: nothing.
   * Why: used when the visitor navigates elsewhere mid-switch or the new page is too slow.
   */
  const abort = useCallback(() => {
    const root = rootRef.current;
    if (!runRef.current || !root) return finish();
    runRef.current = null;
    uncover();
    root
      .animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: FADE,
        easing: "ease-out",
        fill: "forwards",
      })
      .finished.then(finish, finish);
  }, [finish]);

  /**
   * Starts a switch to `href` if it applies.
   *
   * Input: `href`, the destination link.
   * Output: true if the switch started, false if the link should navigate normally.
   *
   * Why: checks every skip rule (running switch, reduced motion, test browser, other site,
   * non-journey pages, same page), then snapshots the screen and renders the overlay.
   */
  const begin = useCallback((href: string) => {
    if (runRef.current || reducedMotion()) return false;
    if (navigator.webdriver && !window.__AIDIS_APP_SWITCH__) return false;
    const url = new URL(href, window.location.href);
    if (url.origin !== window.location.origin) return false;
    // Both pages must be journey pages (index -1 means "not one of the five").
    const from = appSwitchIndex(window.location.pathname);
    const to = appSwitchIndex(url.pathname);
    if (from < 0 || to < 0 || from === to) return false;

    // Phones: bring the header back at once (it hides while scrolling down).
    const header = document.querySelector<HTMLElement>("[data-site-header]");
    if (header?.hasAttribute("data-hidden")) {
      // Turn off the transition, show it, force a layout so the change applies now, then restore.
      header.style.transition = "none";
      header.removeAttribute("data-hidden");
      void header.offsetHeight;
      header.style.transition = "";
    }
    const next: Run = {
      id: ++counter.current,
      from,
      to,
      href: url.pathname + url.search + url.hash,
      fromSnapshot: snapshotViewport(headerHeight()),
      g: measure(),
    };
    // A promise the route-change effect resolves once the new page is copied into its window.
    let resolve!: (ok: boolean) => void;
    const promise = new Promise<boolean>((r) => (resolve = r));
    ready.current = { promise, resolve };
    runRef.current = next;
    document.documentElement.dataset.appSwitch = "";
    setRun(next);
    return true;
  }, []);

  // Hand-over for the phone menu, and the click handler for every other link. It listens on
  // `window` in the capture phase, so it decides before Next.js's own link handling.
  useEffect(() => {
    handOver = begin;
    /**
     * Global link click handler (capture phase).
     *
     * Input: `event`, the click.
     * Output: nothing.
     *
     * Why: starts the switch for plain left clicks on journey links and stops Next.js from
     * handling them; anything else is left to the browser and Next.js.
     */
    const onClick = (event: MouseEvent) => {
      // Middle clicks and modifier clicks (new tab, new window) keep the default behaviour.
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      const link = (event.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href]");
      // Links that open elsewhere or download a file are not page changes.
      if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download"))
        return;
      if (link.closest("#mobile-menu")) return; // the menu hands over itself, after closing
      if (runRef.current) {
        abort(); // rapid navigation: this click goes through as a plain navigation
        return;
      }
      if (begin(link.href)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("click", onClick, true);
    return () => {
      handOver = null;
      window.removeEventListener("click", onClick, true);
    };
  }, [abort, begin]);

  // The route changed. To the destination: copy its first screen into the window. Anywhere else
  // (back/forward during a switch, another navigation): stop.
  useEffect(() => {
    const current = runRef.current;
    if (!current) return;
    if (pathname === journeyPages[current.to].href) {
      // Wait two frames so the new page has laid out and painted before it is copied.
      let frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
          if (runRef.current !== current) return;
          const target = slotRefs.current[current.to];
          if (!target) return;
          targetPairs.current = mountSnapshot(target, snapshotViewport(headerHeight()));
          // The destination copy plays along with the live page (its entrance animations start
          // at opacity 0: frozen, the window would stay black until the zoom).
          for (const { copy, live } of targetPairs.current) {
            if (live.currentTime != null) copy.currentTime = Number(live.currentTime);
            copy.play();
          }
          // Fade the copy in over the placeholder, then tell the timeline the page is ready.
          target.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, fill: "both" });
          ready.current?.resolve(true);
        });
      });
      return () => cancelAnimationFrame(frame);
    }
    // Still on the starting page means navigation has not happened yet; anything else aborts.
    if (pathname !== journeyPages[current.from].href) abort();
  }, [pathname, abort]);

  // The timeline, started once the overlay is on screen with the current page in its window.
  useLayoutEffect(() => {
    if (!run) return;
    const g = run.g;
    const root = rootRef.current!;
    const wins = winRefs.current;
    const fromSlot = slotRefs.current[run.from];
    // Put the click-time copy of the current page into its window.
    if (fromSlot) mountSnapshot(fromSlot, run.fromSnapshot);
    // Hold the page still while the switch runs (cheaper than restyling the root).
    /** Blocks wheel and touch scrolling. Input: the event. Output: nothing. */
    const hold = (event: Event) => event.preventDefault();
    /** Blocks scrolling keys. Input: the keydown event. Output: nothing. */
    const holdKeys = (event: KeyboardEvent) => {
      if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(event.key)) {
        event.preventDefault();
      }
    };
    window.addEventListener("wheel", hold, { passive: false });
    window.addEventListener("touchmove", hold, { passive: false });
    window.addEventListener("keydown", holdKeys);
    // The live page is fully covered from here: hide it so it does not paint under the overlay.
    document.documentElement.dataset.appSwitchCover = "";
    // Navigate now that the overlay is committed: the new page renders (a lower-priority
    // transition) while the animation plays.
    routerRef.current.push(run.href, {
      transitionTypes: [APP_SWITCH, ...routeTransitionTypes(journeyPages[run.from].href, run.href)],
    });

    /** True while this run is still the active one (not finished, aborted or replaced). */
    const alive = () => runRef.current === run;
    const total = SHRINK + SLIDE;
    /** Turns a time in ms into a keyframe offset (0–1) within the shrink-and-slide. */
    const at = (ms: number) => ms / total;
    // Every animation started here, so the cleanup can cancel them all.
    const anims: Animation[] = [];
    /**
     * Starts a Web Animation and records it.
     *
     * Input: `el`, the element (nothing happens if missing); `frames`; `options`.
     * Output: the Animation, or null when there was no element.
     *
     * Why: every step uses fill "both" and must be cancellable in the cleanup.
     */
    const play = (
      el: Element | null | undefined,
      frames: Keyframe[],
      options: KeyframeAnimationOptions,
    ) => {
      if (!el) return null;
      const a = el.animate(frames, { fill: "both", ...options });
      anims.push(a);
      return a;
    };

    // 1. Shrink and slide: the desktop appears as the current page becomes a window, then the row
    // slides so the destination window takes the centre.
    play(root.querySelector(".asw-chrome"), [{ opacity: 0 }, { opacity: 1 }], {
      duration: 180,
      easing: "ease-out",
    });
    let slide: Animation | null = null; // the current page's window marks the timeline
    journeyPages.forEach((_, i) => {
      const el = wins[i];
      // Where this window sits when the current page is centred (a) and when the destination is (b).
      const a = slot(g, i - run.from);
      const b = slot(g, i - run.to);
      // The current page starts full size and shrinks; the others start in place. Then all slide.
      const frames: Keyframe[] =
        i === run.from
          ? [
              { transform: FULL, offset: 0, easing: EASE_SHRINK },
              { transform: a, offset: at(SHRINK), easing: EASE_SLIDE },
              { transform: b, offset: 1 },
            ]
          : [
              { transform: a, offset: 0 },
              { transform: a, offset: at(SHRINK), easing: EASE_SLIDE },
              { transform: b, offset: 1 },
            ];
      const moved = play(el, frames, { duration: total });
      if (i === run.from) slide = moved;
      // Side windows sit back (dimmed); the focused one is lit.
      const dimA = i === run.from ? 0 : 0.5;
      const dimB = i === run.to ? 0 : 0.5;
      play(
        el?.querySelector(".asw-dim"),
        [
          { opacity: i === run.from ? 0 : dimA, offset: 0 },
          { opacity: dimA, offset: at(SHRINK), easing: EASE_SLIDE },
          { opacity: dimB, offset: 1 },
        ],
        { duration: total },
      );
    });

    // Halfway through the slide the dock and window frames light the destination.
    // An empty animation is used as a timer, so it follows the same (slowable) timeline.
    const midway = play(root, [], { duration: SHRINK + SLIDE / 2 });
    midway?.finished.then(
      () => {
        if (!alive()) return;
        // Set on the elements directly: a React update here could restart the new page's render.
        wins.forEach((w, i) => w?.setAttribute("data-state", i === run.to ? "focus" : "side"));
        root.querySelectorAll(".asw-dock-item").forEach((d, i) => {
          d.toggleAttribute("data-active", i === run.to);
        });
      },
      () => undefined,
    );

    // 2. Opening (during the slide): the destination's loading bar fills and zoom outlines open
    // out from it.
    const opening = play(root, [], { duration: LOAD_AT });
    opening?.finished.then(
      () => {
        if (!alive()) return;
        root.dataset.phase = "opening";
        const label = root.querySelector(".asw-label");
        if (label) label.textContent = `Opening ${journeyPages[run.to].app}`;
        const status = wins[run.to]?.querySelector(".asw-status-text");
        if (status) status.textContent = "Loading";
      },
      () => undefined,
    );
    const target = wins[run.to];
    // The loading bar fills in ten pixel steps.
    const bar = play(
      target?.querySelector(".asw-fill"),
      [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }],
      { duration: LOAD, delay: LOAD_AT, easing: "steps(10, end)" },
    );
    // Two outlines grow from the centre window to full size, 80ms apart.
    root.querySelectorAll<HTMLElement>(".asw-zoom").forEach((rect, n) => {
      play(
        rect,
        [
          { transform: slot(g, 0), opacity: 0 },
          { opacity: 0.9, offset: 0.2 },
          { transform: FULL, opacity: 0 },
        ],
        {
          duration: LOAD + ZOOM - 40,
          delay: LOAD_AT + n * 80,
          easing: "cubic-bezier(0.3, 0, 0.5, 1)",
        },
      );
    });

    // If the new page has not rendered in time, resolve "not ready" so the switch aborts.
    const timeout = window.setTimeout(() => {
      if (alive()) ready.current?.resolve(false);
    }, READY_TIMEOUT);

    (async () => {
      // Wait for the slide, the loading bar and the destination copy; `ok` is the ready result.
      const [, , ok] = await Promise.all([
        (slide as Animation | null)?.finished.catch(() => undefined),
        bar?.finished.catch(() => undefined),
        ready.current?.promise,
      ]);
      if (!alive()) return;
      if (!ok) return abort(); // the page is slow: let it arrive without the zoom

      // 3. Zoom: the destination window grows back to the full page while the desktop fades.
      root.dataset.phase = "zoom";
      // Line the playing destination copy up with the live page once more, so the hand-over at
      // full size is exact.
      for (const { copy, live } of targetPairs.current) {
        if (live.currentTime != null) copy.currentTime = Number(live.currentTime);
      }
      // Fade the desktop chrome and every other window while the destination grows.
      play(root.querySelector(".asw-chrome"), [{ opacity: 1 }, { opacity: 0 }], {
        duration: ZOOM * 0.6,
        easing: "ease-in",
      });
      journeyPages.forEach((_, i) => {
        if (i !== run.to)
          play(wins[i], [{ opacity: 1 }, { opacity: 0 }], {
            duration: ZOOM * 0.6,
            easing: "ease-in",
          });
      });
      const zoom = play(target, [{ transform: slot(g, 0) }, { transform: FULL }], {
        duration: ZOOM,
        easing: EASE_ZOOM,
      });
      await zoom?.finished.catch(() => undefined);
      if (!alive()) return;

      // 4. The window now covers exactly the live page: let it through. The typed hero sentence
      // may have moved on since the copy was taken (a slow phone): match it first, or the two
      // texts cross-fade.
      const typed = document.querySelectorAll<HTMLElement>("main [data-typed]:not(.asw *)");
      slotRefs.current[run.to]?.querySelectorAll<HTMLElement>("[data-typed]").forEach((el, i) => {
        const live = typed[i];
        if (live && el.textContent !== live.textContent) el.textContent = live.textContent;
      });
      // Show the live page underneath and fade the overlay away.
      uncover();
      const out = root.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: FADE,
        easing: "ease-out",
        fill: "forwards",
      });
      anims.push(out);
      await out.finished.catch(() => undefined);
      if (alive()) finish();
    })();

    // Cleanup (run ends or is replaced): stop the timer, unblock scrolling, cancel animations.
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener("wheel", hold);
      window.removeEventListener("touchmove", hold);
      window.removeEventListener("keydown", holdKeys);
      anims.forEach((a) => a.cancel());
    };
  }, [run, abort, finish]);

  // Nothing is rendered between switches.
  if (!run) return null;
  const g = run.g;

  return (
    // Decorative and non-interactive (aria-hidden, inert); placed under the header.
    <div
      ref={rootRef}
      className="asw"
      data-phase="switch"
      aria-hidden="true"
      inert
      style={{ top: g.top, height: g.h }}
    >
      {/* The desktop stays opaque throughout, so the live page never shows around a window;
          only its chrome fades in and out. */}
      <div className="asw-desk screen-grid">
        <div className="asw-chrome">
          <div
            // Fake OS menu bar along the top of the desktop.
            className="asw-menu pixel"
          >
            <span>
              ◆ AIDIS OS<span className="asw-menu-extra"> · File · Edit · View · Special</span>
              <span className="asw-menu-file"> · File</span>
            </span>
            <span>Switch</span>
          </div>
          <ul
            // Decorative desktop icons.
            className="asw-icons pixel"
          >
            <li>
              <span className="asw-icon asw-icon-folder" />
              <span className="asw-icon-label">Projects</span>
            </li>
            <li>
              <span className="asw-icon asw-icon-data" />
              <span className="asw-icon-label">Data</span>
            </li>
            <li>
              <span className="asw-icon asw-icon-tools" />
              <span className="asw-icon-label">Tools</span>
            </li>
          </ul>
          <p className="asw-label pixel" style={{ top: g.labelTop }}>
            Switch to…
          </p>
          <div
            // Dock with one item per journey page; the current page starts highlighted.
            className="asw-dock pixel"
          >
            {journeyPages.map((p, i) => (
              <span
                key={p.slug}
                className="asw-dock-item"
                data-active={i === run.from || undefined}
              >
                <span className="asw-dock-long">{p.app}</span>
                <span className="asw-dock-short">{p.dock}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {[0, 1].map((n) => (
        <span
          // The two zoom outlines used in the opening phase.
          key={n}
          className="asw-zoom"
        />
      ))}

      {journeyPages.map((p, i) => {
        // One window per journey page, laid out in a row around the current page.
        const state = i === run.from ? "focus" : "side";
        return (
          <div
            key={p.slug}
            ref={(el) => {
              winRefs.current[i] = el;
            }}
            className="asw-win"
            data-state={state}
            data-from={i === run.from || undefined}
            style={{
              transform: slot(g, i - run.from),
              // Current page on top, destination next, the rest behind.
              zIndex: i === run.from ? 3 : i === run.to ? 2 : 1,
            }}
          >
            <div className="asw-bar pixel">
              <span className="asw-box" />
              <span className="asw-title">{p.app}</span>
              <span className="asw-box" />
            </div>
            <div className="asw-body">
              {/* Until the page copy arrives (it covers this): the program name and a cursor. */}
              <span className="asw-placeholder pixel">
                {p.app}
                <span className="asw-caret" />
              </span>
              <div
                ref={(el) => {
                  slotRefs.current[i] = el;
                }}
                className="asw-slot"
              />
              <span
                // Dark layer that dims side windows.
                className="asw-dim"
              />
            </div>
            <div
              // Status bar with the loading bar that fills on the destination.
              className="asw-status pixel"
            >
              <span className="asw-status-text">Ready</span>
              <span className="asw-track">
                <span className="asw-fill" />
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
