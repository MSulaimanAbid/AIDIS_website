/**
 * @file Wrapper that tilts the hero illustration toward the mouse pointer.
 *
 * Why it exists: the client asked for the hero art to react to hover and otherwise keep its idle
 * motion; this component feeds the pointer position to CSS, which does the actual tilting.
 */
"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Hero illustration hover (Dec 2026 request: "it should move when the user hovers on it,
 * otherwise it should rotate or wave"). While a mouse is over the illustration area its idle
 * float pauses and the drawing tilts and shifts toward the pointer (`data-hover`, `--tx`, `--ty`
 * from -1 to 1; app/styles/pixel-art.css .px-tilt). On leave it eases back and the idle motion resumes.
 * Only for fine pointers that can hover, and never with reduced motion; touch screens keep the
 * idle motion. The homepage logo opts out in CSS and only floats.
 *
 * Input: `className`, classes for the wrapper; `children`, the illustration.
 * Output: a <div> wrapping the children.
 *
 * Why: keeps the pointer maths in one place so each hero only has to wrap its art.
 */
export function HoverTilt({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const can = matchMedia("(hover: hover) and (pointer: fine)");
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    // Latest pointer position, from -1 (left/top) to 1 (right/bottom).
    let x = 0;
    let y = 0;

    /**
     * Writes the stored position to CSS variables. Input: none. Output: nothing.
     * Why: runs once per animation frame so fast mouse moves do not flood style updates.
     */
    const apply = () => {
      frame = 0;
      el.style.setProperty("--tx", x.toFixed(3));
      el.style.setProperty("--ty", y.toFixed(3));
    };
    /**
     * Pointer move handler.
     *
     * Input: `e`, the pointer event.
     * Output: nothing.
     *
     * Why: turns the pointer position inside the box into -1..1 values and turns hover mode on.
     */
    const onMove = (e: PointerEvent) => {
      // Mouse only: pen and touch keep the idle motion.
      if (e.pointerType !== "mouse" || !can.matches || calm.matches) return;
      const r = el.getBoundingClientRect();
      // Map the pointer from 0..width to -1..1, clamped in case it is just outside the box.
      x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
      el.dataset.hover = "";
      if (!frame) frame = requestAnimationFrame(apply);
    };
    /**
     * Pointer leave handler (also used for cleanup). Input: none. Output: nothing.
     * Why: removes hover mode and the variables so the art eases back and resumes its idle motion.
     */
    const onLeave = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      delete el.dataset.hover;
      el.style.removeProperty("--tx");
      el.style.removeProperty("--ty");
    };

    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      onLeave();
    };
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
