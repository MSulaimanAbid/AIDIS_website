import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Framed panel for illustrations and sample screens in page headers and feature sections. Reads as
 * a small app window: a title bar with an optional label (e.g. "Illustration · fictional data").
 */
export function VisualFrame({
  label,
  tone = "deep",
  bleed = false,
  className,
  children,
}: {
  label?: ReactNode;
  tone?: "deep" | "light";
  /** Let the content run to the frame's edges (for full-bleed illustrations). */
  bleed?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const deep = tone === "deep";
  const bar = (
    <div
      className={cn(
        "flex items-center gap-3 border-b px-4 py-3",
        deep ? "border-white/8" : "border-line",
      )}
    >
      <span aria-hidden="true" className="flex gap-1.5">
        {[0, 1, 2].map((i) => (
          <span key={i} className={cn("size-2.5 rounded-full", deep ? "bg-white/15" : "bg-line")} />
        ))}
      </span>
      {label && (
        <figcaption
          className={cn(
            "text-sm leading-5 font-medium",
            deep ? "text-on-night-muted" : "text-muted",
          )}
        >
          {label}
        </figcaption>
      )}
    </div>
  );
  const body = <div className={bleed ? undefined : "p-5 md:p-6"}>{children}</div>;

  if (!deep) {
    return (
      <figure
        className={cn(
          "overflow-hidden rounded-panel border border-line bg-surface text-ink shadow-raised",
          className,
        )}
      >
        {bar}
        {body}
      </figure>
    );
  }

  // Dark tone: a glass bezel around a near-black window, matching the homepage visual.
  return (
    <figure
      className={cn(
        "rounded-[1.75rem] glass p-2 text-white shadow-[0_40px_80px_-40px_rgb(7_6_10/0.9)]",
        className,
      )}
    >
      <div className="overflow-hidden rounded-[1.35rem] border border-white/8 bg-night">
        {bar}
        {body}
      </div>
    </figure>
  );
}
