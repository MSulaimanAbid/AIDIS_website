import type { ReactNode } from "react";
import { WindowBar } from "@/components/ui/Window";
import { cn } from "@/lib/cn";

/**
 * Frame for illustrations and sample screens: a dark retro window (title bar, 2px outline, pixel
 * shadow). The caption sits below in mono meta (e.g. "Illustration · fictional data").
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
      <div className="window flex min-w-0 flex-col on-panel">
        <WindowBar />
        <div className={cn("min-w-0 flex-1 overflow-hidden", !bleed && "p-5", frameClassName)}>
          {children}
        </div>
      </div>
      {label && <figcaption className="mt-3 font-mono text-meta text-faint">{label}</figcaption>}
    </figure>
  );
}
