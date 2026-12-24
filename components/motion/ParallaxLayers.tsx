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

type Layer = {
  el: HTMLElement;
  kind: "screen" | "media";
  depth: number;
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

function hold(el: HTMLElement) {
  const anim = el.animate([{ translate: "0px 0px" }, { translate: "0px 0px" }], {
    duration: 1000,
    fill: "both",
  });
  anim.pause();
  anim.currentTime = 0;
  return anim;
}

function place(anim: Animation, x: number, y: number) {
  const value = `${x}px ${y}px`;
  (anim.effect as KeyframeEffect | null)?.setKeyframes([
    { translate: value },
    { translate: value },
  ]);
}

/** Pointer smoothing per frame (0–1); the lean eases after the pointer instead of snapping. */
const EASE = 0.08;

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

        const render = () => {
          frame = 0;
          const y = window.scrollY;
          at.x += (aim.x - at.x) * EASE;
          at.y += (aim.y - at.y) * EASE;
          const settling = Math.abs(aim.x - at.x) > 0.002 || Math.abs(aim.y - at.y) > 0.002;

          for (const l of layers) {
            let py: number;
            if (l.kind === "screen") {
              py = Math.min(1, Math.max(0, y / vh)) * l.depth;
            } else {
              const centre = l.top + l.height / 2 - y;
              // Off screen: nothing to move.
              if (centre < -l.height || centre > vh + l.height) continue;
              const p = (vh / 2 - centre) / (vh / 2 + l.height / 2);
              py = Math.min(1, Math.max(-1, p)) * l.depth;
            }
            const px = -at.x * l.mouse;
            py -= at.y * l.mouse;
            const rx = Math.round(px * 10) / 10;
            const ry = Math.round(py * 10) / 10;
            if (rx !== l.px || ry !== l.py) place(l.anim, rx, ry);
            l.px = rx;
            l.py = ry;
          }
          if (settling) schedule();
        };

        function schedule() {
          if (!frame) frame = requestAnimationFrame(render);
        }

        const onPointer = (e: PointerEvent) => {
          if (e.pointerType !== "mouse" || !fine.matches || small.matches) return;
          aim.x = (e.clientX / window.innerWidth) * 2 - 1;
          aim.y = (e.clientY / vh) * 2 - 1;
          schedule();
        };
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
          for (const l of layers) l.anim.cancel();
        };
        // Re-run on navigation: the new page brings its own layers.
      }),
    [pathname],
  );

  return null;
}
