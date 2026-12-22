import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "@/components/ui/Icon";

export type Feature = { icon?: IconName; title: string; text: ReactNode };

const columnClasses = {
  2: "md:grid-cols-2",
  3: "md:grid-cols-3",
  4: "sm:grid-cols-2 lg:grid-cols-4",
} as const;

/** Icon + title + short text, in an even grid. Used for problems solved, deliverables and similar. */
export function FeatureGrid({
  items,
  columns = 3,
  headingLevel: H = "h3",
  tone = "light",
  className,
}: {
  items: readonly Feature[];
  columns?: keyof typeof columnClasses;
  headingLevel?: "h3" | "h4";
  /** `light` cards have the surface fill; `outline` drops the fill for a lighter list. */
  tone?: "light" | "outline";
  className?: string;
}) {
  return (
    <ul
      data-reveal="stagger"
      className={cn("grid gap-5 md:gap-6", columnClasses[columns], className)}
    >
      {items.map((item) => (
        <li
          key={item.title}
          className={cn(
            "flex flex-col gap-4 rounded-card p-5 sm:p-6 md:p-8",
            // Phones: the icon sits beside the title, so each card is shorter.
            item.icon &&
              "max-md:grid max-md:grid-cols-[auto_minmax(0,1fr)] max-md:items-center max-md:gap-x-4",
            tone === "light" ? "border border-line bg-surface" : "border border-line/80",
          )}
        >
          {item.icon && (
            <span className="grid size-11 place-items-center rounded-control border border-lavender/20 bg-lavender/10 text-lavender md:mb-4">
              <Icon name={item.icon} className="size-5" />
            </span>
          )}
          <H className="text-subtitle font-medium text-white">{item.title}</H>
          <div className="text-muted max-md:col-span-2">{item.text}</div>
        </li>
      ))}
    </ul>
  );
}
