/**
 * @file A grid of short feature items (title, text, optional icon).
 *
 * What it does: lays items out side by side from a chosen breakpoint and as
 * stacked rows below it, each on a top hairline.
 *
 * Why it exists: audiences, problems solved, deliverables and similar lists
 * all share this layout, so it lives in one reusable block.
 */
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "@/components/ui/Icon";

/** One grid item: an optional icon, a title and descriptive text. */
export type Feature = { icon?: IconName; title: string; text: ReactNode };

/** Columns from which width the items sit side by side; below it they are stacked rows. */
const columnClasses = {
  2: "md:grid-cols-2 md:gap-x-8",
  3: "lg:grid-cols-3 lg:gap-x-8",
  4: "sm:grid-cols-2 sm:gap-x-8 lg:grid-cols-4",
} as const;

/**
 * Short items (title + text, optional icon) on top hairlines: side by side from the `columns`
 * breakpoint, stacked rows below it. An icon, when given, sits in a small purple pixel tile. Used for audiences, problems solved, deliverables and similar.
 *
 * Input: `items` (the features), `columns` (2, 3 or 4; default 3), `headingLevel`
 * ("h3" or "h4"; default "h3") and an optional `className`.
 * Output: a `<ul>` of feature items.
 *
 * Why: lets each page show a list of points with the right heading level for
 * its outline and a column count that fits the content.
 */
export function FeatureGrid({
  items,
  columns = 3,
  headingLevel: H = "h3",
  className,
}: {
  items: readonly Feature[];
  columns?: keyof typeof columnClasses;
  headingLevel?: "h3" | "h4";
  /** Accepted for older callers; every item is the same flat row. */
  tone?: "light" | "outline";
  className?: string;
}) {
  // While items are stacked, the last one gets a bottom border so the list is closed off.
  const stacked = {
    2: "max-md:last:border-b",
    3: "max-lg:last:border-b",
    4: "max-sm:last:border-b",
  }[columns];
  return (
    <ul data-reveal="stagger" className={cn("grid", columnClasses[columns], className)}>
      {items.map((item) => (
        <li
          key={item.title}
          className={cn(
            "flex flex-col gap-2 border-t border-line py-6",
            // Stacked rows (768–1023px for three columns): the title beside its text.
            columns === 3 &&
              "md:max-lg:grid md:max-lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:max-lg:gap-8",
            stacked,
          )}
        >
          <div className="flex items-center gap-3">
            {item.icon && (
              <span
                // Decorative icon tile; the title already carries the meaning.
                aria-hidden="true"
                className="inline-flex size-8 shrink-0 items-center justify-center border-2 border-outline bg-titlebar text-cream"
              >
                <Icon name={item.icon} className="size-4" />
              </span>
            )}
            <H className="text-h3 text-ink">{item.title}</H>
          </div>
          <div className="measure text-muted">{item.text}</div>
        </li>
      ))}
    </ul>
  );
}
