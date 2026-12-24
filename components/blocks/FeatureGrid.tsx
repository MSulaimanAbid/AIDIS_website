import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "@/components/ui/Icon";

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
