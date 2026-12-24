import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * First screen of every public page (unslop redesign, Dec 2026). As tall as its content: no forced
 * full-height screen. The fixed 64px header overlays its top, so the top padding leaves 48px between
 * the header and the headline on phones, 96px on tablets and 128px from 1024px. The bottom follows
 * the section rhythm, and the next section drops its top padding (globals.css [data-rhythm]).
 */
export function Stage({
  labelledBy,
  className,
  innerClassName,
  children,
}: {
  /** id of the page's h1. */
  labelledBy: string;
  className?: string;
  innerClassName?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={labelledBy}
      data-rhythm
      className={cn("relative pt-28 text-ink md:pt-40 lg:pt-48", className)}
    >
      <div className={cn("container-site", innerClassName)}>{children}</div>
    </section>
  );
}
