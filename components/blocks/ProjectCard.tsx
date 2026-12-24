import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { stretchedLinkClasses } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { StatusLabel, type StatusTone } from "@/components/ui/StatusLabel";

/**
 * Work card: a flat surface with the illustration on top, then category, status tag, name,
 * description and one action. With `href` the whole card is clickable through a stretched heading
 * link (no nested interactive content) and its hairline and fill step up on hover; without it the
 * card is static and `note` explains why there is nothing to open yet.
 */
export function ProjectCard({
  title,
  description,
  category,
  status,
  visual,
  href,
  cta = "Open project",
  note,
  headingLevel: H = "h3",
  wideOnTablet = false,
  featured = false,
  className,
}: {
  title: string;
  description?: ReactNode;
  category: string;
  status: { label: string; tone?: StatusTone };
  /** Decorative illustration for the top of the card; it should be aria-hidden. */
  visual: ReactNode;
  href?: ComponentProps<typeof Link>["href"];
  cta?: string;
  note?: ReactNode;
  headingLevel?: "h2" | "h3";
  /** From 768px to 1023px, put the visual beside the text (for one-column lists at that width). */
  wideOnTablet?: boolean;
  /** Homepage featured prototypes: the hard offset shadow and its 2px hover lift (globals.css). */
  featured?: boolean;
  className?: string;
}) {
  return (
    <article
      className={cn(
        "relative flex h-full flex-col overflow-hidden rounded-card border border-line bg-surface",
        wideOnTablet && "md:max-lg:flex-row",
        href && "card-interactive",
        featured && "card-featured",
        className,
      )}
    >
      <div
        className={cn(
          "relative aspect-[16/10] overflow-hidden border-b border-line",
          // Three narrow columns from 1024px to 1279px: a taller preview so its rows fit.
          featured && "lg:max-xl:aspect-[4/3]",
          wideOnTablet &&
            "md:max-lg:aspect-auto md:max-lg:w-[46%] md:max-lg:shrink-0 md:max-lg:border-r md:max-lg:border-b-0",
        )}
      >
        <div className="absolute inset-0">{visual}</div>
      </div>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <p className="text-small text-muted">{category}</p>
          <StatusLabel tone={status.tone ?? "neutral"}>{status.label}</StatusLabel>
        </div>
        <H className="mt-4 text-h3 text-ink">
          {href ? (
            <Link href={href} className={stretchedLinkClasses}>
              {title}
            </Link>
          ) : (
            title
          )}
        </H>
        {description && <div className="mt-2 flex-1 text-muted">{description}</div>}
        {href ? (
          <p
            aria-hidden="true"
            className="mt-6 inline-flex items-center gap-2 text-label font-medium text-lavender"
          >
            {cta}
            <Icon name="arrow-right" />
          </p>
        ) : (
          note && <p className="mt-6 text-small text-muted">{note}</p>
        )}
      </div>
    </article>
  );
}
