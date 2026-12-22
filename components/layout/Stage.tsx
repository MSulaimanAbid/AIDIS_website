import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * One-screen first composition used at the top of every public page (redesign brief, option A).
 * From 1024px it fills the viewport height (100svh) — the header bar overlays its top — and lays
 * out as a column so a `footer` slot can sit on the bottom edge. Below 1024px it is a normal,
 * content-height section: phones never get a forced full-height screen.
 *
 * Transparent: the near-black base and purple edge light come from the shared page backdrop
 * (SiteChrome, globals.css .page-backdrop), so the first screen flows into the next section.
 * Layers, back to front: optional backdrop → optional horizon arc → content.
 */
export function Stage({
  labelledBy,
  arc = false,
  arcContent,
  backdrop,
  compact = false,
  footer,
  className,
  innerClassName,
  children,
}: {
  /** id of the page's h1. */
  labelledBy: string;
  /** Glowing horizon arc at the bottom edge. Use on a few pages only. */
  arc?: boolean;
  /** Drawn inside the arc's ellipse box (the homepage's network of points). */
  arcContent?: ReactNode;
  /** Extra decorative layer behind the content (the homepage's drifting light). */
  backdrop?: ReactNode;
  /** Tighter top and bottom spacing from 1024px (first screens that carry a form). */
  compact?: boolean;
  /** Pinned to the bottom of the screen on desktop (services strip, scroll cue …). */
  footer?: ReactNode;
  className?: string;
  innerClassName?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={labelledBy}
      className={cn("relative isolate overflow-hidden text-white", className)}
    >
      {backdrop}
      {arc && (
        <div
          aria-hidden="true"
          className="stage-arc-layer pointer-events-none absolute inset-0 -z-10"
          data-parallax="screen"
          data-parallax-depth="10"
        >
          <div className="stage-arc animate-fade">{arcContent}</div>
        </div>
      )}
      <div
        className={cn(
          "relative container-site flex flex-col pb-12 lg:min-h-svh",
          compact ? "lg:pt-24 lg:pb-6" : "lg:pt-28 lg:pb-10",
          "pt-28 md:pt-32",
          innerClassName,
        )}
      >
        <div className="flex flex-1 flex-col justify-center">{children}</div>
        {footer && <div className="mt-10 lg:mt-8">{footer}</div>}
      </div>
    </section>
  );
}
