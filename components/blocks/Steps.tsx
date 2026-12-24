import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type Step = { title: string; text: ReactNode };

/**
 * Numbered steps on hairlines, numbered 01, 02, 03 in DM Mono. `row` lays them side by side from
 * 768px (the top hairlines join into one line); `column` keeps them stacked, for narrow columns.
 * They rise in one after another as they scroll into view.
 */
export function Steps({
  steps,
  layout = "row",
  headingLevel: H = "h3",
  className,
}: {
  steps: readonly Step[];
  layout?: "row" | "column";
  headingLevel?: "h3" | "h4";
  /** Accepted for older callers; steps look the same on every surface. */
  onDeep?: boolean;
  className?: string;
}) {
  const row = layout === "row";
  return (
    <ol
      data-reveal="stagger"
      className={cn("grid", row ? "md:grid-cols-3 md:gap-x-8" : "", className)}
    >
      {steps.map((step, i) => (
        <li
          key={step.title}
          className={cn(
            "grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 border-t border-line py-6",
            row && "md:grid-cols-1 md:gap-y-4 md:pb-0",
            !row && "last:border-b",
          )}
        >
          <span className="pt-0.5 font-mono text-meta text-faint md:pt-1">
            <span className="sr-only">Step </span>
            {String(i + 1).padStart(2, "0")}
          </span>
          <div>
            <H className="text-h3 text-ink">{step.title}</H>
            <div className="mt-2 text-muted">{step.text}</div>
          </div>
        </li>
      ))}
    </ol>
  );
}
