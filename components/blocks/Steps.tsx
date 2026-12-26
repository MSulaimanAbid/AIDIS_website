/**
 * @file A numbered list of process steps (01, 02, 03 ...).
 *
 * What it does: shows each step's number in a pixel square next to its title
 * and text, either side by side or stacked.
 *
 * Why it exists: several pages explain "how we work" as steps; this keeps the
 * numbering, layout and reveal animation consistent.
 */
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** One step: a title and its description. */
export type Step = { title: string; text: ReactNode };

/**
 * Numbered steps on hairlines, numbered 01, 02, 03 in pixel squares (concept video timeline). `row` lays them side by side from
 * 768px (the top hairlines join into one line); `column` keeps them stacked, for narrow columns.
 * They rise in one after another as they scroll into view.
 *
 * Input: `steps`, optional `layout` ("row" | "column"; default "row"),
 * `headingLevel` ("h3" | "h4"; default "h3") and `className`.
 * Output: an ordered list (`<ol>`) of steps.
 *
 * Why: an ordered list tells assistive technology the steps are a sequence,
 * and the shared component keeps every process section looking the same.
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
            // Number in a narrow first column, text beside it.
            "grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 border-t border-line py-6",
            // In a row, the number sits above the text instead.
            row && "md:grid-cols-1 md:gap-y-4 md:pb-0",
            // Stacked steps close the list with a bottom line.
            !row && "last:border-b",
          )}
        >
          <span
            // The number square; its sr-only "Step " prefix makes screen readers say "Step 01", not a bare number.
            className="inline-flex size-9 items-center justify-center border-2 border-outline bg-lavender-fill pixel text-pixel text-lavender-ink shadow-px-sm"
          >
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
