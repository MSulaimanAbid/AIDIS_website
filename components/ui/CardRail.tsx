/**
 * @file A sideways-scrolling row of cards with a working retro scrollbar.
 *
 * What it does: renders a scroll-snapping list of cards and, below it, a
 * custom scrollbar (thumb, track and arrow buttons) that reflects and controls
 * the row's scroll position.
 *
 * Why it exists: long card lists fit on small screens without a tall page,
 * and the custom bar matches the retro look while native scrolling still works.
 */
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
 *
 * Input: `label` (accessible name of the list), `children` (the `<li>` cards)
 * and optional `className`.
 * Output: the scrolling `<ul>` plus the custom scrollbar (hidden when nothing scrolls).
 *
 * Why: progressive enhancement: the row works without JavaScript and gains the
 * retro scrollbar when the script runs.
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
  // Unique id so the buttons and scrollbar can point at the list with aria-controls.
  const listId = useId();
  const ref = useRef<HTMLUListElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  // While dragging: pointer start x, the row's scrollLeft at start, and pixels scrolled per pixel dragged.
  const drag = useRef<{ x: number; left: number; ratio: number } | null>(null);
  // At the start / at the end / whether the row scrolls at all / scroll position in percent.
  const [state, setState] = useState({ start: true, end: false, scrolls: false, value: 0 });

  /**
   * Sizes and places the thumb from the row's real scroll position.
   *
   * Input: none (reads the row, track and thumb elements).
   * Output: none; sets the thumb's width and position directly and updates `state`.
   *
   * Why: the thumb is styled directly (no re-render per scroll frame), and
   * state only changes when the button or ARIA values actually change.
   */
  const update = useCallback(() => {
    const el = ref.current;
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!el || !track || !thumb) return;
    // How far the row can scroll, in pixels.
    const max = Math.max(0, el.scrollWidth - el.clientWidth);
    const trackW = track.clientWidth;
    // Thumb width matches the visible share of the row, at least 40px so it stays grabbable.
    const thumbW = max ? Math.max(40, (el.clientWidth / el.scrollWidth) * trackW) : trackW;
    const x = max ? (el.scrollLeft / max) * (trackW - thumbW) : 0;
    thumb.style.width = `${thumbW}px`;
    thumb.style.transform = `translateX(${x}px)`;
    // A 4px tolerance absorbs sub-pixel rounding at the ends.
    const next = {
      start: el.scrollLeft <= 4,
      end: el.scrollLeft >= max - 4,
      scrolls: max > 4,
      value: max ? Math.round((el.scrollLeft / max) * 100) : 0,
    };
    // Keep the same object when nothing changed, so React skips the re-render.
    setState((s) =>
      s.start === next.start &&
      s.end === next.end &&
      s.scrolls === next.scrolls &&
      s.value === next.value
        ? s
        : next,
    );
  }, []);

  // Enhance the row: hide the native scrollbar and keep the custom one in sync on scroll and resize.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.setAttribute("data-enhanced", "");
    let frame = 0;
    // Throttle to one update per animation frame.
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    update();
    el.addEventListener("scroll", onScroll, { passive: true });
    // Resizing the row or the track changes the thumb's size, so recompute then too.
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

  /** Scroll behaviour: instant for reduced-motion users, smooth otherwise. */
  const smooth = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";

  /**
   * One card (plus the gap) left or right.
   *
   * Input: `dir`, -1 for left or 1 for right.
   * Output: none; scrolls the row by the first card's width plus the gap.
   *
   * Why: the arrow buttons, track clicks and arrow keys all move by one card.
   */
  const step = (dir: 1 | -1) => {
    const el = ref.current;
    const card = el?.firstElementChild as HTMLElement | null;
    if (!el || !card) return;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    el.scrollBy({ left: dir * (card.offsetWidth + gap), behavior: smooth() });
  };

  // Dragging the thumb: snapping is paused while it moves (it would fight every frame) and comes
  // back on release, when the row settles on the nearest card.
  /**
   * Starts a thumb drag (primary button only).
   *
   * Input: `e`, the pointer-down event on the thumb.
   * Output: none; records the start point, pauses snapping and captures the pointer.
   */
  const onThumbDown = (e: PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!el || !track || !thumb || e.button !== 0) return;
    e.preventDefault();
    // Stop the track's own pointer-down handler from also stepping a card.
    e.stopPropagation();
    const max = el.scrollWidth - el.clientWidth;
    // Room the thumb can travel; the ratio converts thumb movement into row scroll.
    const room = track.clientWidth - thumb.offsetWidth;
    drag.current = { x: e.clientX, left: el.scrollLeft, ratio: room > 0 ? max / room : 0 };
    el.style.scrollSnapType = "none";
    el.style.scrollBehavior = "auto";
    // Capture keeps move events coming even when the pointer leaves the thumb.
    thumb.setPointerCapture(e.pointerId);
    thumb.setAttribute("data-dragging", "");
  };
  /**
   * Scrolls the row as the thumb is dragged.
   *
   * Input: `e`, the pointer-move event.
   * Output: none; sets the row's scrollLeft (ignored when not dragging).
   */
  const onThumbMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const el = ref.current;
    if (!d || !el) return;
    el.scrollLeft = d.left + (e.clientX - d.x) * d.ratio;
  };
  /**
   * Ends a thumb drag (pointer up or cancelled).
   *
   * Input: `e`, the pointer event.
   * Output: none; releases the pointer and restores snapping and scroll behaviour.
   */
  const onThumbUp = (e: PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!drag.current || !el) return;
    drag.current = null;
    thumbRef.current?.releasePointerCapture(e.pointerId);
    thumbRef.current?.removeAttribute("data-dragging");
    // Clearing the inline styles hands control back to the CSS (snapping on again).
    el.style.scrollSnapType = "";
    el.style.scrollBehavior = "";
  };

  /**
   * Clicking the empty track moves one card towards the click.
   *
   * Input: `e`, the pointer-down event on the track.
   * Output: none; steps left or right depending on which side of the thumb was hit.
   */
  const onTrackDown = (e: PointerEvent<HTMLDivElement>) => {
    const thumb = thumbRef.current;
    // Only react to clicks on the track itself, not on the thumb inside it.
    if (!thumb || e.button !== 0 || e.target !== e.currentTarget) return;
    step(e.clientX < thumb.getBoundingClientRect().left ? -1 : 1);
  };

  /**
   * Arrow-key support on the scrollbar.
   *
   * Input: `e`, the key event.
   * Output: none; Left/Right step one card and the key's default is prevented;
   * other keys are left alone.
   */
  const onBarKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") step(-1);
    else if (e.key === "ArrowRight") step(1);
    else return;
    e.preventDefault();
  };

  return (
    <div className={cn("flex flex-col gap-5", className)}>
      <ul
        // Focusable so keyboard users can scroll the row with the arrow keys.
        ref={ref}
        id={listId}
        aria-label={label}
        tabIndex={0}
        className="card-rail"
      >
        {children}
      </ul>
      <div
        // Invisible (but still taking space) when all cards already fit.
        className={cn("rail-bar", !state.scrolls && "invisible")}
      >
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
