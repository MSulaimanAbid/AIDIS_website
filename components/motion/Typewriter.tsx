"use client";

import { useEffect, useRef } from "react";

/** Milliseconds per typed character (before the small per-key variation), per erased one, and pauses. */
const TYPE_MS = 62;
const ERASE_MS = 30;
const HOLD_MS = 2400;
const GAP_MS = 500;

/**
 * Hero typewriter (Dec 2026 hero brief): types one sentence character by character, holds it,
 * erases it character by character, pauses, then types the next, round and round while the hero
 * is on screen.
 *
 * - The server renders the first sentence complete, so it reads without scripts, with reduced
 *   motion (nothing moves) and before hydration (no blank first paint).
 * - Every sentence is also drawn invisibly in the same grid cell (CSS generated text, so it is not
 *   page text), so the box is always as tall as the longest one at the current width: no layout
 *   jumps while typing or wrapping.
 * - It is decoration (aria-hidden): the page's h1 (visually hidden) carries the first sentence.
 * - It stops while the hero is off screen or the tab is hidden, and picks up where it left off.
 */
export function Typewriter({
  sentences,
  className,
}: {
  sentences: readonly string[];
  className?: string;
}) {
  const live = useRef<HTMLSpanElement>(null);
  const root = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = live.current;
    const box = root.current;
    if (!el || !box || sentences.length === 0) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let index = 0;
    let length = sentences[0].length;
    let phase: "hold" | "erase" | "gap" | "type" = "hold";
    let timer = 0;
    let visible = true;

    const show = () => {
      el.textContent = sentences[index].slice(0, length);
    };
    // A natural rhythm: a little slower after spaces and punctuation, a fixed small variation per
    // key otherwise (deterministic, so every visit feels the same).
    const typeDelay = (ch: string, i: number) =>
      TYPE_MS + ((i * 37) % 5) * 9 + (ch === " " ? 40 : 0) + (/[.,]/.test(ch) ? 160 : 0);

    const step = () => {
      timer = 0;
      if (!visible || document.hidden) return;
      const sentence = sentences[index];
      let wait: number;
      if (phase === "hold") {
        phase = "erase";
        wait = ERASE_MS;
      } else if (phase === "erase") {
        length -= 1;
        show();
        if (length <= 0) {
          phase = "gap";
          wait = GAP_MS;
        } else wait = ERASE_MS;
      } else if (phase === "gap") {
        index = (index + 1) % sentences.length;
        phase = "type";
        wait = TYPE_MS;
      } else {
        length += 1;
        show();
        if (length >= sentence.length) {
          phase = "hold";
          wait = HOLD_MS;
        } else wait = typeDelay(sentence[length - 1], length);
      }
      timer = window.setTimeout(step, wait);
    };
    const resume = () => {
      if (!timer && visible && !document.hidden) timer = window.setTimeout(step, HOLD_MS / 2);
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) resume();
    });
    io.observe(box);
    const onVisibility = () => resume();
    document.addEventListener("visibilitychange", onVisibility);
    timer = window.setTimeout(step, HOLD_MS);

    return () => {
      window.clearTimeout(timer);
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      el.textContent = sentences[0];
    };
  }, [sentences]);

  return (
    <span ref={root} aria-hidden="true" className={`typewriter ${className ?? ""}`}>
      {/* Sizing copies, drawn from the attribute by CSS so they are not page text. */}
      {sentences.map((s) => (
        <span key={s} className="typewriter-ghost" data-text={s}>
          <span className="typewriter-cursor" />
        </span>
      ))}
      <span className="typewriter-live">
        <span ref={live} data-typed>
          {sentences[0]}
        </span>
        <span className="typewriter-cursor" />
      </span>
    </span>
  );
}
