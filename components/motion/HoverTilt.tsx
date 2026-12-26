"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Hero illustration hover (Dec 2026 request: "it should move when the user hovers on it,
 * otherwise it should rotate or wave"). While a mouse is over the illustration area its idle
 * float pauses and the drawing tilts and shifts toward the pointer (`data-hover`, `--tx`, `--ty`
 * from -1 to 1; globals.css .px-tilt). On leave it eases back and the idle motion resumes.
 * Only for fine pointers that can hover, and never with reduced motion; touch screens keep the
 * idle motion. The homepage logo opts out in CSS and only floats.
 */
export function HoverTilt({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const can = matchMedia("(hover: hover) and (pointer: fine)");
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let x = 0;
    let y = 0;

    const apply = () => {
      frame = 0;
      el.style.setProperty("--tx", x.toFixed(3));
      el.style.setProperty("--ty", y.toFixed(3));
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !can.matches || calm.matches) return;
      const r = el.getBoundingClientRect();
      x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
      el.dataset.hover = "";
      if (!frame) frame = requestAnimationFrame(apply);
    };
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
