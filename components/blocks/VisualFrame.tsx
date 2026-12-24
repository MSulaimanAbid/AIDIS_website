import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Flat frame for illustrations and sample screens: surface fill, hairline, 16px corners, no window
 * chrome. The caption sits below in DM Mono meta (e.g. "Illustration · fictional data").
 */
export function VisualFrame({
  label,
  bleed = false,
  className,
  frameClassName,
  children,
}: {
  label?: ReactNode;
  /** Accepted for older callers; every frame is the same flat surface. */
  tone?: "deep" | "light";
  /** Let the content run to the frame's edges (for full-bleed illustrations). */
  bleed?: boolean;
  className?: string;
  /** Extra classes for the framed box (not the caption). */
  frameClassName?: string;
  children: ReactNode;
}) {
  return (
    <figure className={cn("text-ink", className)}>
      <div
        className={cn(
          "overflow-hidden rounded-card border border-line bg-surface",
          !bleed && "p-5",
          frameClassName,
        )}
      >
        {children}
      </div>
      {label && <figcaption className="mt-3 font-mono text-meta text-faint">{label}</figcaption>}
    </figure>
  );
}
