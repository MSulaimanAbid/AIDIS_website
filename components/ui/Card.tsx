import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { PixelArrow } from "./Button";
import { CardBar } from "./Window";

/** Plain card: a cream panel with the window outline and pixel shadow, no title bar. */
export const cardClasses = "window on-cream p-5 sm:p-6";

export function Card({
  as: Tag = "article",
  className,
  children,
}: {
  /** Accepted for older callers; every card is the same cream panel. */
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
  "after:absolute after:inset-0 after:z-10 focus-visible:shadow-none focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-offset-4 focus-visible:after:outline-(--focus-ring)";

/** The "Learn more ▸" plate at the foot of a linked card: looks like a button, is decoration. */
export function CardAction({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex min-h-8 items-center gap-2 self-start border-2 border-outline bg-raised px-2.5 pixel text-pixel text-cream-ink shadow-[2px_2px_0_0_var(--color-outline)]",
        className,
      )}
    >
      {children}
      <PixelArrow />
    </span>
  );
}

/**
 * Whole-card link as a small cream window. The heading holds the only link; a stretched
 * pseudo-element makes the whole card clickable without nesting interactive content. Hover lifts
 * the card and turns its bar purple (globals.css .card-interactive).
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
      className={cn("window card-interactive relative flex h-full flex-col on-cream", className)}
    >
      <CardBar />
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        {eyebrow && <div className="mb-3">{eyebrow}</div>}
        <H className="text-h3 text-ink">
          <Link href={href} className={stretchedLinkClasses}>
            {title}
          </Link>
        </H>
        {children && <div className="mt-2 flex-1 text-muted">{children}</div>}
        <CardAction className="mt-6">{cta}</CardAction>
      </div>
    </article>
  );
}
