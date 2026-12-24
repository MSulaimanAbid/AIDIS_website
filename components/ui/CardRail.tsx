"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { PixelArrow } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

/**
 * A horizontal row of equal-width cards that scrolls sideways with scroll snapping (globals.css
 * .card-rail). On phones each card takes about 82% of the width so the next one peeks in; from
 * 640px they keep a fixed 22rem.
 *
 * Under the row sits a retro scrollbar (globals.css .rail-bar) that really drives the row: the
 * lavender thumb shows which part is in view and can be dragged; clicking the track moves one
 * card; the ◂ ▸ end buttons step a card at a time and turn off at either end. Touch, trackpad and
 * mouse-wheel scrolling of the row itself keep working, and the row stays focusable so the arrow
 * keys scroll it. The browser's own scrollbar is hidden only once this script runs
 * (`data-enhanced`), so without JavaScript the native one is still there.
 */
export function CardRail({
  label,
  children,
  className,
}: {
  /** Accessible name of the scrolling list, e.g. "AIDIS services". */
  label: string;
  /** The `<li>` cards. */
  children: ReactNode;
  className?: string;
}) {
  const listId = useId();
  const ref = useRef<HTMLUListElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number; ratio: number } | null>(null);
  const [state, setState] = useState({ start: true, end: false, scrolls: false, value: 0 });

  /** Sizes and places the thumb from the row's real scroll position. */
  const update = useCallback(() => {
    const el = ref.current;
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!el || !track || !thumb) return;
    const max = Math.max(0, el.scrollWidth - el.clientWidth);
    const trackW = track.clientWidth;
    const thumbW = max ? Math.max(40, (el.clientWidth / el.scrollWidth) * trackW) : trackW;
    const x = max ? (el.scrollLeft / max) * (trackW - thumbW) : 0;
    thumb.style.width = `${thumbW}px`;
    thumb.style.transform = `translateX(${x}px)`;
    const next = {
      start: el.scrollLeft <= 4,
      end: el.scrollLeft >= max - 4,
      scrolls: max > 4,
      value: max ? Math.round((el.scrollLeft / max) * 100) : 0,
    };
    setState((s) =>
      s.start === next.start &&
      s.end === next.end &&
      s.scrolls === next.scrolls &&
      s.value === next.value
        ? s
        : next,
    );
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.setAttribute("data-enhanced", "");
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    update();
    el.addEventListener("scroll", onScroll, { passive: true });
    const ro = new ResizeObserver(onScroll);
    ro.observe(el);
    if (trackRef.current) ro.observe(trackRef.current);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("scroll", onScroll);
      ro.disconnect();
      el.removeAttribute("data-enhanced");
    };
  }, [update]);

  const smooth = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";

  /** One card (plus the gap) left or right. */
  const step = (dir: 1 | -1) => {
    const el = ref.current;
    const card = el?.firstElementChild as HTMLElement | null;
    if (!el || !card) return;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    el.scrollBy({ left: dir * (card.offsetWidth + gap), behavior: smooth() });
  };

  // Dragging the thumb: snapping is paused while it moves (it would fight every frame) and comes
  // back on release, when the row settles on the nearest card.
  const onThumbDown = (e: PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!el || !track || !thumb || e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const max = el.scrollWidth - el.clientWidth;
    const room = track.clientWidth - thumb.offsetWidth;
    drag.current = { x: e.clientX, left: el.scrollLeft, ratio: room > 0 ? max / room : 0 };
    el.style.scrollSnapType = "none";
    el.style.scrollBehavior = "auto";
    thumb.setPointerCapture(e.pointerId);
    thumb.setAttribute("data-dragging", "");
  };
  const onThumbMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const el = ref.current;
    if (!d || !el) return;
    el.scrollLeft = d.left + (e.clientX - d.x) * d.ratio;
  };
  const onThumbUp = (e: PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!drag.current || !el) return;
    drag.current = null;
    thumbRef.current?.releasePointerCapture(e.pointerId);
    thumbRef.current?.removeAttribute("data-dragging");
    el.style.scrollSnapType = "";
    el.style.scrollBehavior = "";
  };

  // Clicking the empty track moves one card towards the click.
  const onTrackDown = (e: PointerEvent<HTMLDivElement>) => {
    const thumb = thumbRef.current;
    if (!thumb || e.button !== 0 || e.target !== e.currentTarget) return;
    step(e.clientX < thumb.getBoundingClientRect().left ? -1 : 1);
  };

  const onBarKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") step(-1);
    else if (e.key === "ArrowRight") step(1);
    else return;
    e.preventDefault();
  };

  return (
    <div className={cn("flex flex-col gap-5", className)}>
      <ul ref={ref} id={listId} aria-label={label} tabIndex={0} className="card-rail">
        {children}
      </ul>
      <div className={cn("rail-bar", !state.scrolls && "invisible")}>
        <button
          type="button"
          className="rail-bar-button"
          onClick={() => step(-1)}
          disabled={state.start}
          aria-label="Show previous cards"
          aria-controls={listId}
        >
          <PixelArrow className="rotate-180" />
        </button>
        <div
          ref={trackRef}
          role="scrollbar"
          aria-controls={listId}
          aria-orientation="horizontal"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={state.value}
          aria-label={`Scroll ${label}`}
          // The row itself is the keyboard stop; this handles arrow keys if it gets focus anyway.
          tabIndex={-1}
          onKeyDown={onBarKey}
          onPointerDown={onTrackDown}
          className="rail-bar-track"
        >
          <div
            ref={thumbRef}
            className="rail-bar-thumb"
            onPointerDown={onThumbDown}
            onPointerMove={onThumbMove}
            onPointerUp={onThumbUp}
            onPointerCancel={onThumbUp}
          >
            <span aria-hidden="true" className="rail-bar-grip" />
          </div>
        </div>
        <button
          type="button"
          className="rail-bar-button"
          onClick={() => step(1)}
          disabled={state.end}
          aria-label="Show next cards"
          aria-controls={listId}
        >
          <PixelArrow />
        </button>
      </div>
    </div>
  );
}
