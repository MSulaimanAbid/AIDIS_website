/**
 * @file The card used to present one project on the Work page and homepage.
 *
 * What it does: draws a dark retro window with an illustration, category,
 * status tag, name, description and either an "open" action or a note.
 *
 * Why it exists: every project listing shares this card, so projects look
 * the same everywhere and the clickable-card accessibility pattern is
 * implemented once.
 */
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { stretchedLinkClasses } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { StatusLabel, type StatusTone } from "@/components/ui/StatusLabel";
import { CardBar } from "@/components/ui/Window";

/**
 * Work card: a dark retro window (card bar, illustration, then category, status tag, name,
 * description and one action). With `href` the whole card is clickable through a stretched heading
 * link (no nested interactive content) and it lifts on its pixel shadow on hover; without it the
 * card is static and `note` explains why there is nothing to open yet. `featured` cards also
 * animate their preview on hover, focus or (touch screens) scrolling into view (globals.css).
 *
 * Input: `title`, `category`, `status` ({ label, tone? }), `visual` (decorative art),
 * and optional `description`, `href`, `cta` (default "Open project"), `note`,
 * `headingLevel`, `wideOnTablet`, `featured`, `className`.
 * Output: an `<article>` card.
 *
 * Why: one card for both openable projects and name-only ones, so the list
 * stays consistent while being honest about which projects can be opened.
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
        "window relative flex h-full min-w-0 flex-col on-panel",
        // Only linked cards get the hover lift, so static cards do not look clickable.
        href && "card-interactive",
        featured && "card-featured",
        className,
      )}
    >
      <CardBar />
      <div className={cn("flex flex-1 flex-col", wideOnTablet && "md:max-lg:flex-row")}>
        <div
          className={cn(
            "relative aspect-[16/10] overflow-hidden border-b-2 border-outline bg-night",
            // Three narrow columns from 1024px to 1279px: a taller preview so its rows fit.
            featured && "lg:max-xl:aspect-[4/3]",
            // Side-by-side tablet layout: the visual becomes a left column with a right border.
            wideOnTablet &&
              "md:max-lg:aspect-auto md:max-lg:w-[46%] md:max-lg:shrink-0 md:max-lg:border-r-2 md:max-lg:border-b-0",
          )}
        >
          <div className="card-visual absolute inset-0">{visual}</div>
        </div>
        <div className="flex flex-1 flex-col p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <p className="pixel text-pixel text-lavender">{category}</p>
            <StatusLabel tone={status.tone ?? "neutral"}>{status.label}</StatusLabel>
          </div>
          <H className="mt-4 text-h3 text-ink">
            {href ? (
              <Link
                // The heading link is stretched over the whole card, so the card has one link only.
                href={href}
                className={stretchedLinkClasses}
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
              // The action text is visual only (aria-hidden); the heading link is what gets announced.
              aria-hidden="true"
              className="mt-6 inline-flex items-center gap-2 pixel text-pixel text-lavender"
            >
              {cta}
              <Icon name="arrow-right" />
            </p>
          ) : (
            note && <p className="mt-6 text-small text-muted">{note}</p>
          )}
        </div>
      </div>
    </article>
  );
}
