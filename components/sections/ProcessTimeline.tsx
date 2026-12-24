"use client";

import { useEffect, useRef, type CSSProperties } from "react";

export const processSteps = [
  { title: "Discover", text: "We learn the workflow and where it slows your team down." },
  { title: "Plan", text: "We agree on scope, data and what a good result looks like." },
  { title: "Develop", text: "We build in short cycles you can test as we go." },
  { title: "Deliver", text: "We launch, hand over and stay close while it settles in." },
] as const;

/**
 * "From first call to launch" (concept video): four numbered pixel squares on one line. Each time
 * the timeline scrolls into view the line fills and the squares light up one after another
 * (globals.css .timeline, `data-lit`). From 768px the steps sit side by side on the line; on
 * phones they stack, centred. The `data-lit` attribute is set by this component only, so React
 * and the observer never disagree about it.
 */
export function ProcessTimeline({ className }: { className?: string }) {
  const ref = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !("IntersectionObserver" in window)) {
      el.setAttribute("data-lit", "");
      return;
    }
    // Lights up once 40% of the timeline is visible and resets only after it has left the
    // viewport completely, so it replays on every return (scrolling up or down) but never
    // restarts while any part of it is still on screen.
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.intersectionRatio >= 0.4) el.setAttribute("data-lit", "");
          else if (!e.isIntersecting) el.removeAttribute("data-lit");
        }
      },
      { threshold: [0, 0.4] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <ol
      ref={ref}
      className={`timeline relative grid gap-10 md:grid-cols-4 md:gap-6 ${className ?? ""}`}
    >
      {/* The line joining the squares, from the first square's centre to the last (768px+). */}
      <span
        aria-hidden="true"
        className="absolute top-7 right-[12.5%] left-[12.5%] hidden h-1 -translate-y-1/2 bg-line-strong md:block"
      >
        <span className="timeline-fill absolute inset-0 bg-lavender-fill" />
      </span>
      {processSteps.map((step, i) => (
        <li
          key={step.title}
          className="timeline-step relative flex flex-col items-center gap-3 text-center"
          style={{ "--i": i } as CSSProperties}
        >
          <span
            aria-hidden="true"
            className="step-square relative z-10 flex size-14 items-center justify-center border-2 border-outline pixel text-pixel-lg shadow-px"
          >
            {String(i + 1).padStart(2, "0")}
          </span>
          <h3 className="mt-2 pixel text-pixel-lg text-ink">
            <span className="sr-only">Step {i + 1}: </span>
            {step.title}
          </h3>
          <p className="max-w-[16rem] text-small text-muted">{step.text}</p>
          <span
            aria-hidden="true"
            className="border-2 border-outline bg-cream px-2 py-0.5 pixel text-[0.625rem] leading-4 text-cream-ink"
          >
            Step {String(i + 1).padStart(2, "0")}
          </span>
        </li>
      ))}
    </ol>
  );
}
