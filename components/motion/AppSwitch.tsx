"use client";

import "./app-switch.css";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { APP_SWITCH, appSwitchIndex, journeyPages, routeTransitionTypes } from "@/lib/journey";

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

/** Unscaled heights of a window's title and status bars (px). */
const BAR = 44;
const STATUS = 40;

type Snapshot = { host: HTMLElement; records: AnimRecord[] };
type AnimRecord = {
  tag: string;
  name: string;
  pseudo: string | null;
  time: number;
  /** The running original, to line the frozen copy up with it later. */
  live: Animation;
};
/** A frozen copy's animation and the live one it was copied from. */
type AnimPair = { copy: Animation; live: Animation };
type Run = {
  id: number;
  from: number;
  to: number;
  href: string;
  from_snapshot: Snapshot;
  g: Geometry;
};
type Geometry = {
  /** Header height: the layer starts below it. */
  top: number;
  w: number;
  h: number;
  k: number;
  kn: number;
  dy: number;
  gap: number;
  labelTop: number;
};

declare global {
  interface Window {
    __AIDIS_APP_SWITCH__?: boolean;
  }
}

let handOver: ((href: string) => boolean) | null = null;

/**
 * For links that navigate on their own (the phone menu closes first, then navigates): plays the
 * app switch to `href` if it applies and returns true; false means "navigate as usual".
 */
export function startAppSwitch(href: string): boolean {
  return handOver?.(href) ?? false;
}

function headerHeight() {
  return document.querySelector<HTMLElement>("[data-site-header]")?.offsetHeight ?? 64;
}

/**
 * Clones the part of the page between `top` and the bottom of the viewport: each top-level section
 * (and the footer) that shows there, placed exactly where it is on screen. Running CSS animations
 * are recorded so the copies can resume at the same point.
 */
function snapshotViewport(top: number): Snapshot {
  const host = document.createElement("div");
  host.className = "asw-snap";
  const records: AnimRecord[] = [];
  const tagged: Element[] = [];
  const bottom = window.innerHeight;
  const blocks = Array.from(
    document.querySelectorAll<HTMLElement>("main section, body footer"),
  ).filter((el) => !el.closest(".asw") && !el.parentElement?.closest("main section, footer"));
  for (const el of blocks) {
    const r = el.getBoundingClientRect();
    if (r.bottom <= top || r.top >= bottom || r.height === 0) continue;
    for (const a of el.getAnimations({ subtree: true })) {
      if (!(a instanceof CSSAnimation) || !(a.effect instanceof KeyframeEffect)) continue;
      const target = a.effect.target;
      if (!target || a.currentTime == null) continue;
      let tag = target.getAttribute("data-asw");
      if (!tag) {
        tag = String(tagged.length);
        target.setAttribute("data-asw", tag);
        tagged.push(target);
      }
      records.push({
        tag,
        name: a.animationName,
        pseudo: a.effect.pseudoElement,
        time: Number(a.currentTime),
        live: a,
      });
    }
    const copy = el.cloneNode(true) as HTMLElement;
    copy.removeAttribute("id");
    copy.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
    Object.assign(copy.style, {
      position: "absolute",
      left: `${r.left}px`,
      top: `${r.top - top}px`,
      width: `${r.width}px`,
      height: `${r.height}px`,
      margin: "0",
      boxSizing: "border-box",
    });
    host.appendChild(copy);
  }
  tagged.forEach((t) => t.removeAttribute("data-asw"));
  return { host, records };
}

/**
 * Puts a snapshot into a window with its animations frozen exactly where the originals were: a
 * still copy costs one paint, where moving ones would repaint the window on every frame.
 */
function mountSnapshot(slot: HTMLElement, { host, records }: Snapshot): AnimPair[] {
  slot.replaceChildren(host);
  const pairs: AnimPair[] = [];
  for (const rec of records) {
    const el = host.querySelector(`[data-asw="${rec.tag}"]`);
    const anim = el
      ?.getAnimations()
      .find(
        (a) =>
          a instanceof CSSAnimation &&
          a.animationName === rec.name &&
          ((a.effect as KeyframeEffect | null)?.pseudoElement ?? null) === rec.pseudo,
      );
    if (!anim) continue;
    anim.pause();
    anim.currentTime = rec.time;
    pairs.push({ copy: anim, live: rec.live });
  }
  // Animations the originals did not have yet (none expected) stay still too.
  host.getAnimations({ subtree: true }).forEach((a) => a.playState === "running" && a.pause());
  host.querySelectorAll("[data-asw]").forEach((n) => n.removeAttribute("data-asw"));
  return pairs;
}

/** Shows the live page under the overlay again (it is hidden while fully covered). */
function uncover() {
  delete document.documentElement.dataset.appSwitchCover;
}

/** Window sizes for the current viewport (the layer under the header). */
function measure(): Geometry {
  const top = headerHeight();
  const w = document.documentElement.clientWidth;
  const h = window.innerHeight - top;
  const phone = w < 768;
  const menu = 28;
  const label = phone ? 44 : 48;
  const dock = phone ? 64 : 84;
  const band = h - menu - label - dock;
  const k = Math.min(phone ? 0.74 : 0.6, band / (h + BAR + STATUS));
  const kn = k * 0.84;
  const centre = menu + label + band / 2 + ((BAR - STATUS) * k) / 2;
  const dy = centre - h / 2;
  const labelTop = centre - (k * h) / 2 - BAR * k - 30;
  return { top, w, h, k, kn, dy, gap: w * (phone ? 0.05 : 0.06), labelTop };
}

/** The transform of a window `offset` places from the focused one. */
function slot(g: Geometry, offset: number) {
  if (offset === 0) return `translate(0px, ${g.dy}px) scale(${g.k})`;
  const first = (g.k * g.w) / 2 + g.gap + (g.kn * g.w) / 2;
  const x = Math.sign(offset) * (first + (Math.abs(offset) - 1) * (g.kn * g.w + g.gap));
  return `translate(${x}px, ${g.dy}px) scale(${g.kn})`;
}
const FULL = "translate(0px, 0px) scale(1)";

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function AppSwitch() {
  const router = useRouter();
  // Read through a ref: the timeline must not restart if the router object changes mid-switch.
  const routerRef = useRef(router);
  useEffect(() => {
    routerRef.current = router;
  }, [router]);
  const pathname = usePathname();
  const [run, setRun] = useState<Run | null>(null);
  const runRef = useRef<Run | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const winRefs = useRef<(HTMLDivElement | null)[]>([]);
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const ready = useRef<{ promise: Promise<boolean>; resolve: (ok: boolean) => void } | null>(null);
  const counter = useRef(0);
  const targetPairs = useRef<AnimPair[]>([]);

  const finish = useCallback(() => {
    runRef.current = null;
    ready.current?.resolve(false);
    ready.current = null;
    uncover();
    delete document.documentElement.dataset.appSwitch;
    targetPairs.current = [];
    setRun(null);
  }, []);

  /** Stops a running switch: the overlay fades out quickly over whatever page is now showing. */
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

  const begin = useCallback((href: string) => {
    if (runRef.current || reducedMotion()) return false;
    if (navigator.webdriver && !window.__AIDIS_APP_SWITCH__) return false;
    const url = new URL(href, window.location.href);
    if (url.origin !== window.location.origin) return false;
    const from = appSwitchIndex(window.location.pathname);
    const to = appSwitchIndex(url.pathname);
    if (from < 0 || to < 0 || from === to) return false;

    // Phones: bring the header back at once (it hides while scrolling down).
    const header = document.querySelector<HTMLElement>("[data-site-header]");
    if (header?.hasAttribute("data-hidden")) {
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
      from_snapshot: snapshotViewport(headerHeight()),
      g: measure(),
    };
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
    const onClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      const link = (event.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href]");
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
          target.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, fill: "both" });
          ready.current?.resolve(true);
        });
      });
      return () => cancelAnimationFrame(frame);
    }
    if (pathname !== journeyPages[current.from].href) abort();
  }, [pathname, abort]);

  // The timeline, started once the overlay is on screen with the current page in its window.
  useLayoutEffect(() => {
    if (!run) return;
    const g = run.g;
    const root = rootRef.current!;
    const wins = winRefs.current;
    const fromSlot = slotRefs.current[run.from];
    if (fromSlot) mountSnapshot(fromSlot, run.from_snapshot);
    // Hold the page still while the switch runs (cheaper than restyling the root).
    const hold = (event: Event) => event.preventDefault();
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

    const alive = () => runRef.current === run;
    const total = SHRINK + SLIDE;
    const at = (ms: number) => ms / total;
    const anims: Animation[] = [];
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
      const a = slot(g, i - run.from);
      const b = slot(g, i - run.to);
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
    const bar = play(
      target?.querySelector(".asw-fill"),
      [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }],
      { duration: LOAD, delay: LOAD_AT, easing: "steps(10, end)" },
    );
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

    const timeout = window.setTimeout(() => {
      if (alive()) ready.current?.resolve(false);
    }, READY_TIMEOUT);

    (async () => {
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

    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener("wheel", hold);
      window.removeEventListener("touchmove", hold);
      window.removeEventListener("keydown", holdKeys);
      anims.forEach((a) => a.cancel());
    };
  }, [run, abort, finish]);

  if (!run) return null;
  const g = run.g;

  return (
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
          <div className="asw-menu pixel">
            <span>
              ◆ AIDIS OS<span className="asw-menu-extra"> · File · Edit · View · Special</span>
              <span className="asw-menu-file"> · File</span>
            </span>
            <span>Switch</span>
          </div>
          <ul className="asw-icons pixel">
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
          <div className="asw-dock pixel">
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
        <span key={n} className="asw-zoom" />
      ))}

      {journeyPages.map((p, i) => {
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
              <span className="asw-dim" />
            </div>
            <div className="asw-status pixel">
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
