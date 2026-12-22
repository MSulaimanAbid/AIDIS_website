import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon } from "@/components/ui/Icon";
import { StatusLabel, type StatusTone } from "@/components/ui/StatusLabel";

/**
 * Work card: visual, category, status, name, description and one action. With `href` the whole
 * card is clickable through a stretched heading link (no nested interactive content); without it
 * the card is static and `note` explains why there is nothing to open yet.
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
  className?: string;
}) {
  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-card border border-line bg-surface",
        wideOnTablet && "md:max-lg:flex-row",
        href && "card-interactive card-glow",
        className,
      )}
    >
      <div
        className={cn(
          "relative aspect-[16/10] overflow-hidden border-b border-line bg-deep",
          wideOnTablet &&
            "md:max-lg:aspect-auto md:max-lg:w-[46%] md:max-lg:shrink-0 md:max-lg:border-r md:max-lg:border-b-0",
        )}
      >
        <div className="absolute inset-0 transition-transform duration-300 ease-out group-hover:scale-[1.02]">
          {visual}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <p className="text-sm leading-5 font-semibold text-lavender">{category}</p>
          <StatusLabel tone={status.tone ?? "neutral"}>{status.label}</StatusLabel>
        </div>
        <H className="mt-4 text-subtitle font-semibold text-white">
          {href ? (
            <Link
              href={href}
              className="after:absolute after:inset-0 after:rounded-card focus-visible:shadow-none focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-offset-2 focus-visible:after:outline-(--focus-ring)"
            >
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
            className="mt-6 inline-flex items-center gap-1.5 text-label font-semibold text-lavender"
          >
            {cta}
            <Icon name="arrow-right" className="arrow-nudge size-4" />
          </p>
        ) : (
          note && <p className="mt-6 text-label text-muted">{note}</p>
        )}
      </div>
    </article>
  );
}
