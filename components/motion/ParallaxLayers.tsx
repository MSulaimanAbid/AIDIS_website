/**
 * @file Scroll and mouse parallax for marked layers (mainly product visuals).
 *
 * What it does: finds every `[data-parallax]` element and shifts it a few pixels as the page
 * scrolls (and, with a mouse, as the pointer moves), without any React re-render.
 *
 * Why it exists: a subtle depth effect on illustrations, done in one shared script instead of
 * one listener per element.
 */
"use client";

import { useEffect } from "react";
import { whenIdle } from "./idle";
import { usePathname } from "next/navigation";

/*
 * Parallax (parallax brief, Dec 2026; since the unslop redesign used on product visuals only, with
 * `data-parallax="media"` and a depth of 10–12px). Text, buttons, forms and cards never carry it.
 *
 * Mark a layer with `data-parallax` and give its movement in px:
 *   - `data-parallax="screen"`: a first-screen layer. It sinks by `data-parallax-depth` px as the
 *     page scrolls through the first screen (0 at the top, so nothing jumps on load), so it
 *     trails the content above it.
 *   - `data-parallax="media"`: an illustration. It moves from −depth to +depth px while it
 *     crosses the viewport, so it scrolls slightly slower than the text beside it.
 *   - `data-parallax-mouse="8"`: with a mouse, also leans up to 8px away from the pointer.
 * The offset is applied as `translate` (a property the layers' own animations don't use) through
 * one paused Web Animation per layer, never through the `style` attribute: a page's layers can
 * hydrate after this script runs, and an attribute React didn't render would be a hydration
 * mismatch (RevealObserver works the same way). Positions are measured on load and resize, never per frame;
 * scroll and pointer work is batched into one animation frame and React never re-renders.
 * Phones and tablets (below 1024px): half the movement and no pointer effect. Reduced motion:
 * nothing moves (the script stays idle and the CSS ignores the variables).
 */

/** Everything the script tracks for one parallax element. */
type Layer = {
  el: HTMLElement;
  kind: "screen" | "media";
  /** Maximum scroll movement in px (already halved on small screens). */
  depth: number;
  /** Maximum pointer lean in px (0 when there is no pointer effect). */
  mouse: number;
  /** Document top and height for media layers, measured without the current offset. */
  top: number;
  height: number;
  /** Holds the offset (see the note above). */
  anim: Animation;
  /** Last written values, to skip unchanged writes. */
  px: number;
  py: number;
};

/**
 * Creates the paused animation that holds a layer's offset.
 *
 * Input: `el`, the layer element.
 * Output: a paused Animation whose keyframes are later rewritten with the offset.
 *
 * Why: an animation can move the element without touching its `style` attribute (no hydration
 * mismatch). Both keyframes are the same, so the paused time does not matter.
 */
function hold(el: HTMLElement) {
  const anim = el.animate([{ translate: "0px 0px" }, { translate: "0px 0px" }], {
    duration: 1000,
    fill: "both",
  });
  anim.pause();
  anim.currentTime = 0;
  return anim;
}

/**
 * Moves a layer to a new offset.
 *
 * Input: `anim`, the layer's holding animation; `x` and `y`, the offset in px.
 * Output: nothing.
 *
 * Why: rewriting the keyframes is how the offset is applied (see hold()).
 */
function place(anim: Animation, x: number, y: number) {
  const value = `${x}px ${y}px`;
  (anim.effect as KeyframeEffect | null)?.setKeyframes([
    { translate: value },
    { translate: value },
  ]);
}

/** Pointer smoothing per frame (0–1); the lean eases after the pointer instead of snapping. */
const EASE = 0.08;

/**
 * The parallax controller, mounted once in the layout.
 *
 * Input: none (no props).
 * Output: null (renders nothing; it only moves the marked layers).
 *
 * Why: runs the parallax for whatever page is showing and restarts on each navigation so the new
 * page's layers are picked up.
 */
export function ParallaxLayers() {
  const pathname = usePathname();

  // Starts once the browser is idle after hydration (idle.ts).
  useEffect(
    () =>
      whenIdle(() => {
        const still = matchMedia("(prefers-reduced-motion: reduce)");
        const small = matchMedia("(width < 64rem)");
        const fine = matchMedia("(hover: hover) and (pointer: fine)");
        if (still.matches) return;

        let layers: Layer[] = [];
        let frame = 0;
        let vh = window.innerHeight;
        // Pointer position from the viewport centre, −1…1; `aim` is where the pointer is, `at` eases
        // toward it.
        const aim = { x: 0, y: 0 };
        const at = { x: 0, y: 0 };

        /**
         * Finds all layers and measures their positions.
         *
         * Input: none.
         * Output: nothing (replaces `layers` and schedules a render).
         *
         * Why: positions are measured only when the layout changes, never per frame, so scrolling
         * stays cheap. Existing layers keep their animation and last offset.
         */
        const measure = () => {
          vh = window.innerHeight;
          const scale = small.matches ? 0.5 : 1;
          layers = Array.from(document.querySelectorAll<HTMLElement>("[data-parallax]")).map(
            (el) => {
              const prev = layers.find((l) => l.el === el);
              const py = prev?.py ?? 0;
              const r = el.getBoundingClientRect();
              return {
                el,
                kind: el.dataset.parallax === "media" ? "media" : "screen",
                depth: Number(el.dataset.parallaxDepth ?? 12) * scale,
                mouse: small.matches ? 0 : Number(el.dataset.parallaxMouse ?? 0),
                // Subtract the current offset so the stored top is the element's resting place.
                top: r.top + window.scrollY - py,
                height: r.height,
                anim: prev?.anim ?? hold(el),
                px: prev?.px ?? 0,
                py,
              };
            },
          );
          schedule();
        };

        /**
         * Computes and applies every layer's offset for the current frame.
         *
         * Input: none.
         * Output: nothing.
         *
         * Why: the single per-frame step; it keeps asking for frames only while the pointer lean
         * is still easing toward its target.
         */
        const render = () => {
          frame = 0;
          const y = window.scrollY;
          // Ease the lean a fraction of the way toward the pointer each frame.
          at.x += (aim.x - at.x) * EASE;
          at.y += (aim.y - at.y) * EASE;
          const settling = Math.abs(aim.x - at.x) > 0.002 || Math.abs(aim.y - at.y) > 0.002;

          for (const l of layers) {
            let py: number;
            if (l.kind === "screen") {
              // 0 at the top of the page, full depth after one screen of scrolling.
              py = Math.min(1, Math.max(0, y / vh)) * l.depth;
            } else {
              // Distance of the layer's centre from the top of the viewport.
              const centre = l.top + l.height / 2 - y;
              // Off screen: nothing to move.
              if (centre < -l.height || centre > vh + l.height) continue;
              // -1 when entering at the bottom, 0 at the centre, 1 when leaving at the top.
              const p = (vh / 2 - centre) / (vh / 2 + l.height / 2);
              py = Math.min(1, Math.max(-1, p)) * l.depth;
            }
            // Lean away from the pointer.
            const px = -at.x * l.mouse;
            py -= at.y * l.mouse;
            // Round to 0.1px and skip the write when nothing changed.
            const rx = Math.round(px * 10) / 10;
            const ry = Math.round(py * 10) / 10;
            if (rx !== l.px || ry !== l.py) place(l.anim, rx, ry);
            l.px = rx;
            l.py = ry;
          }
          if (settling) schedule();
        };

        /**
         * Requests a render on the next animation frame (at most one pending).
         * Input: none. Output: nothing.
         * Why: batches scroll, pointer and resize work into one update per frame. A function
         * declaration so measure() above can call it.
         */
        function schedule() {
          if (!frame) frame = requestAnimationFrame(render);
        }

        /**
         * Pointer move handler.
         *
         * Input: `e`, the pointer event.
         * Output: nothing.
         *
         * Why: records the pointer position (−1…1 from the centre) for the lean; mouse only, and
         * only on large screens.
         */
        const onPointer = (e: PointerEvent) => {
          if (e.pointerType !== "mouse" || !fine.matches || small.matches) return;
          aim.x = (e.clientX / window.innerWidth) * 2 - 1;
          aim.y = (e.clientY / vh) * 2 - 1;
          schedule();
        };
        /**
         * Pointer leave handler. Input: none. Output: nothing.
         * Why: when the pointer leaves the page the layers ease back to centre.
         */
        const onLeave = () => {
          aim.x = 0;
          aim.y = 0;
          schedule();
        };

        // Measure when the page's layout changes (fonts, streamed sections, resizes). The observer
        // also reports once right after the first layout, which takes the first measurement: reading
        // sizes here, inside the hydration task, would force an extra synchronous layout.
        const ro = new ResizeObserver(measure);
        ro.observe(document.body);
        window.addEventListener("scroll", schedule, { passive: true });
        window.addEventListener("resize", measure);
        // Crossing the 1024px line changes the depth scale and the pointer effect.
        small.addEventListener("change", measure);
        document.addEventListener("pointermove", onPointer, { passive: true });
        document.documentElement.addEventListener("pointerleave", onLeave);

        return () => {
          cancelAnimationFrame(frame);
          ro.disconnect();
          window.removeEventListener("scroll", schedule);
          window.removeEventListener("resize", measure);
          small.removeEventListener("change", measure);
          document.removeEventListener("pointermove", onPointer);
          document.documentElement.removeEventListener("pointerleave", onLeave);
          // Cancelling the animations returns every layer to its normal position.
          for (const l of layers) l.anim.cancel();
        };
        // Re-run on navigation: the new page brings its own layers.
      }),
    [pathname],
  );

  return null;
}
