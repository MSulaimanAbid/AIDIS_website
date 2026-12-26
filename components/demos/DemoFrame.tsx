/**
 * @file The shared window shell and class helpers for every interactive demo.
 *
 * What it does: exports DemoFrame (the retro window with title, "Sample data" note and footer)
 * plus class strings for choices, selects and full-width row lists used inside demos.
 *
 * Why it exists: all demos look and behave the same, and the "sample data / nothing leaves
 * your browser" notes are always shown, without each demo repeating that markup.
 */
import type { ReactNode, Ref } from "react";
import { WindowBar } from "@/components/ui/Window";
import { cn } from "@/lib/cn";

/**
 * Classes for a filter or choice inside a demo (a toggle button or a radio label).
 *
 * Input: `selected`, whether this choice is the active one.
 * Output: a class string.
 *
 * Why: 44px tall, 10px corners; the selected one steps up to the overlay fill with a stronger
 * hairline and primary text, so every demo's choices look the same.
 */
export const choiceClasses = (selected: boolean) =>
  cn(
    "inline-flex min-h-11 items-center justify-center rounded-control border px-4 text-small font-medium whitespace-nowrap transition-colors duration-150",
    selected
      ? "border-line-strong bg-overlay text-ink"
      : "border-line text-muted hover:bg-raised hover:text-ink",
  );

/**
 * Lists of rows run to the frame's edges (`rowsBleed` on the list, `rowInset` on each row), so
 * hairlines span the frame, text stays on the content edge and the marker bar sits at the frame's
 * left edge, as in the homepage excerpt.
 */
export const rowsBleed = "-mx-5 md:-mx-6";
export const rowInset = "px-5 md:px-6";

/** Native select inside a demo: raised fill, a 3:1 control border, room for the chevron. */
export const selectClasses =
  "block min-h-11 w-full appearance-none rounded-control border border-control bg-raised pr-10 pl-4 text-label text-ink transition-colors duration-150 hover:bg-overlay";

/**
 * Shared shell for every interactive demo: a dark retro window with a title bar.
 *
 * Input: `demo` (slug, used for data-demo and the window label), `titleId` and `title` (the
 * heading), optional `headingLevel` (h2 or h3) and `headingRef` (makes the heading focusable),
 * `description`, `children` (the demo body), optional `footer` and `className`.
 * Output: a labelled <section> with header, body and footer.
 *
 * Why: the header row carries the title and the "Sample data" note in Space Mono, which stays
 * visible in every state (roadmap §5.3); the footer states that nothing leaves the browser.
 */
export function DemoFrame({
  demo,
  titleId,
  title,
  headingLevel: H = "h2",
  headingRef,
  description,
  children,
  footer,
  className,
}: {
  /** Analytics name for demo_open (a slug, never user data). */
  demo: string;
  titleId: string;
  title: string;
  headingLevel?: "h2" | "h3";
  headingRef?: Ref<HTMLHeadingElement>;
  description: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <section
      data-demo={demo}
      aria-labelledby={titleId}
      className={cn("window on-panel text-ink", className)}
    >
      <WindowBar label={`${demo}.exe`} />
      <div className="border-b border-line p-5 md:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <H
            id={titleId}
            ref={headingRef}
            // Only focusable by script, and only when a caller wants to move focus here.
            tabIndex={headingRef ? -1 : undefined}
            className="text-h3 text-ink focus:outline-none"
          >
            {title}
          </H>
          <p className="font-mono text-meta text-faint">Sample data · fictional prototype</p>
        </div>
        <div className="mt-2 max-w-[40rem] text-muted">{description}</div>
      </div>
      <div className="p-5 md:p-6">{children}</div>
      <div className="flex flex-col items-start gap-2 border-t border-line px-5 py-4 text-small text-muted md:px-6">
        {footer}
        <p>Runs entirely in your browser. Nothing you do here is sent to AIDIS.</p>
      </div>
    </section>
  );
}
