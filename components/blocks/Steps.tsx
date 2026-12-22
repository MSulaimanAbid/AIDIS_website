import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type Step = { title: string; text: ReactNode };

/**
 * Numbered steps joined by a rule. `row` lays them side by side from 768px (stacked below);
 * `column` keeps them stacked with a vertical rule, for narrow columns.
 */
export function Steps({
  steps,
  layout = "row",
  headingLevel: H = "h3",
  onDeep = false,
  className,
}: {
  steps: readonly Step[];
  layout?: "row" | "column";
  headingLevel?: "h3" | "h4";
  onDeep?: boolean;
  className?: string;
}) {
  const row = layout === "row";
  return (
    <ol
      data-reveal="stagger"
      className={cn("grid gap-8", row && "md:grid-cols-3 md:gap-6", className)}
    >
      {steps.map((step, i) => {
        const last = i === steps.length - 1;
        return (
          <li key={step.title} className={cn("relative flex gap-5", row && "md:flex-col md:gap-0")}>
            {/* Connector: vertical while stacked, horizontal between numbers in a row. */}
            {!last && (
              <span
                aria-hidden="true"
                data-orientation={row ? "row" : "column"}
                className={cn(
                  "step-connector absolute top-12 bottom-[-2rem] left-[1.375rem] w-px",
                  onDeep ? "bg-deep-700" : "bg-line",
                  row &&
                    "md:top-[1.375rem] md:right-[-1.5rem] md:bottom-auto md:left-14 md:h-px md:w-auto",
                )}
              />
            )}
            <span
              className={cn(
                "relative grid size-11 shrink-0 place-items-center rounded-full text-label font-semibold",
                onDeep
                  ? "border border-lavender/40 bg-deep-800 text-lavender"
                  : "border border-lavender/30 bg-lavender-50 text-lavender",
              )}
            >
              <span className="sr-only">Step </span>
              {i + 1}
            </span>
            <div className={cn(row && "md:mt-6")}>
              <H
                className={cn(
                  "text-subtitle font-semibold",
                  onDeep ? "text-white" : "text-white",
                  !row && "pt-2",
                  row && "pt-2 md:pt-0",
                )}
              >
                {step.title}
              </H>
              <div className={cn("mt-2", onDeep ? "text-on-deep-muted" : "text-muted")}>
                {step.text}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
