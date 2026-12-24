import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon } from "./Icon";

/** Flat card: surface fill, hairline, 16px corners, 20px padding on phones and 24px from 640px. */
export const cardClasses = "rounded-card border border-line bg-surface p-5 sm:p-6";

export function Card({
  as: Tag = "article",
  className,
  children,
}: {
  /** Accepted for older callers; every card is the same flat surface. */
  tone?: "default" | "tinted" | "accent";
  as?: "article" | "div" | "li" | "section";
  className?: string;
  children: ReactNode;
}) {
  return <Tag className={cn(cardClasses, className)}>{children}</Tag>;
}

/**
 * The focus ring for a whole-card link: drawn on the stretched pseudo-element, so it outlines the
 * card rather than the heading text.
 */
export const stretchedLinkClasses =
  "after:absolute after:inset-0 after:rounded-[inherit] focus-visible:shadow-none focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-offset-2 focus-visible:after:outline-(--focus-ring)";

/**
 * Whole-card link. The heading holds the only link; a stretched pseudo-element makes the whole card
 * clickable without nesting interactive content or repeating the link for screen readers. Hover:
 * the hairline strengthens and the fill steps up (globals.css .card-interactive).
 */
export function LinkCard({
  href,
  title,
  headingLevel: H = "h3",
  eyebrow,
  children,
  cta = "Learn more",
  className,
}: {
  href: ComponentProps<typeof Link>["href"];
  title: string;
  headingLevel?: "h2" | "h3";
  eyebrow?: ReactNode;
  children?: ReactNode;
  cta?: string;
  className?: string;
}) {
  return (
    <article
      className={cn(
        "card-interactive relative flex h-full flex-col rounded-card border border-line bg-surface p-5 sm:p-6",
        className,
      )}
    >
      {eyebrow && <div className="mb-3">{eyebrow}</div>}
      <H className="text-h3 text-ink">
        <Link href={href} className={stretchedLinkClasses}>
          {title}
        </Link>
      </H>
      {children && <div className="mt-2 flex-1 text-muted">{children}</div>}
      <p
        aria-hidden="true"
        className="mt-6 inline-flex items-center gap-2 text-label font-medium text-lavender"
      >
        {cta}
        <Icon name="arrow-right" />
      </p>
    </article>
  );
}
