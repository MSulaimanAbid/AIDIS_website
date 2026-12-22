import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon } from "./Icon";

type CardTone = "default" | "tinted" | "accent";

const tones: Record<CardTone, string> = {
  default: "border border-line bg-surface",
  tinted: "border border-lavender/12 bg-lavender/[0.05]",
  /** Left lavender rule, as used for the demo list in the company profile. */
  accent: "border border-line border-l-4 border-l-lavender bg-surface",
};

export function Card({
  tone = "default",
  as: Tag = "article",
  className,
  children,
}: {
  tone?: CardTone;
  as?: "article" | "div" | "li" | "section";
  className?: string;
  children: ReactNode;
}) {
  return (
    <Tag className={cn("rounded-card p-5 sm:p-6 md:p-8", tones[tone], className)}>{children}</Tag>
  );
}

/**
 * Whole-card link. The heading holds the only link; a stretched pseudo-element makes the whole card
 * clickable without nesting interactive content or repeating the link for screen readers.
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
        "group card-interactive card-glow relative flex h-full flex-col rounded-card border border-line bg-surface p-5 sm:p-6 md:p-8",
        className,
      )}
    >
      {eyebrow && <div className="mb-3">{eyebrow}</div>}
      <H className="text-subtitle font-medium text-white">
        <Link
          href={href}
          className="after:absolute after:inset-0 after:rounded-card focus-visible:shadow-none focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-offset-2 focus-visible:after:outline-(--focus-ring)"
        >
          {title}
        </Link>
      </H>
      {children && <div className="mt-4 flex-1 text-muted">{children}</div>}
      <p
        aria-hidden="true"
        className="mt-8 inline-flex items-center gap-1.5 text-label font-semibold text-lavender"
      >
        {cta}
        <Icon name="arrow-right" className="arrow-nudge size-4" />
      </p>
    </article>
  );
}
