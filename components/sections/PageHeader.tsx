import type { ReactNode } from "react";
import { Stage } from "@/components/layout/Stage";
import { cn } from "@/lib/cn";

/** Small glass pill above a first-screen headline. */
export function StageBadge({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={cn(
        "inline-flex items-center gap-2 rounded-full glass-soft px-4 py-1.5 text-sm leading-5 font-medium text-on-night-muted",
        className,
      )}
    >
      <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-lavender" />
      {children}
    </p>
  );
}

/**
 * Inner-page first screen with the page's single H1 (redesign brief, option A): a one-screen
 * composition from 1024px built on <Stage>. Text sits left with an optional `visual` on the right,
 * or everything centres (`centered`) with the homepage hero's type sizes, widths and spacing
 * (About, Services, Work). `children` render under the intro (actions); `footer` is pinned to the
 * bottom of the screen.
 */
export function PageHeader({
  eyebrow,
  eyebrowBare = false,
  title,
  intro,
  visual,
  visualDesktopOnly = false,
  arc = false,
  arcContent,
  centered = false,
  footer,
  alignTop = false,
  compact = false,
  visualWidth = "lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,30rem)]",
  stageClassName,
  titleSize,
  children,
}: {
  eyebrow?: ReactNode;
  /** Render `eyebrow` as given instead of inside a badge (e.g. a back link). */
  eyebrowBare?: boolean;
  title: ReactNode;
  intro?: ReactNode;
  visual?: ReactNode;
  /** Hide the visual below 1024px (when the page shows it elsewhere on small screens). */
  visualDesktopOnly?: boolean;
  arc?: boolean;
  /** Drawn inside the arc (as on the homepage). */
  arcContent?: ReactNode;
  centered?: boolean;
  footer?: ReactNode;
  /** Tighter top and bottom spacing from 1024px, for first screens that carry a form. */
  compact?: boolean;
  /** Top-align the text and visual columns instead of centring them. */
  alignTop?: boolean;
  /** Grid template for the text and visual columns from 1024px. */
  visualWidth?: string;
  /** Extra classes for the Stage section (e.g. a taller arc). */
  stageClassName?: string;
  /** Replaces the centred title's size classes (e.g. a short one-word title shown larger). */
  titleSize?: string;
  children?: ReactNode;
}) {
  return (
    <Stage
      labelledBy="page-title"
      arc={arc}
      arcContent={arcContent}
      footer={footer}
      compact={compact}
      className={stageClassName}
    >
      <div
        className={cn(
          "grid gap-12",
          !!visual &&
            cn(visualWidth, alignTop ? "lg:items-start" : "lg:items-center", "lg:gap-14 xl:gap-20"),
        )}
      >
        <div
          className={cn(
            "stage-stagger flex flex-col",
            centered ? "mx-auto max-w-6xl items-center gap-7 text-center" : "items-start gap-6",
          )}
        >
          {eyebrow && (eyebrowBare ? eyebrow : <StageBadge>{eyebrow}</StageBadge>)}
          <h1
            id="page-title"
            className={cn(
              "font-medium text-balance",
              centered
                ? (titleSize ??
                    "text-[2.75rem] leading-[1.05] tracking-[-0.035em] sm:text-display md:text-[4.5rem] md:leading-[1.04] xl:text-hero")
                : "measure text-display-sm tracking-[-0.03em] md:text-[3.25rem] md:leading-[3.75rem] lg:text-headline xl:text-display",
            )}
          >
            {/* Lifts out of a mask (globals.css .reveal-line); the fill sits on the moving span so
                the clipped gradient travels with the text. */}
            <span className="reveal-line">
              <span className={cn("w-fit text-sheen-x", centered && "mx-auto")}>{title}</span>
            </span>
          </h1>
          {intro && (
            <div
              className={cn(
                "text-body text-on-night-muted md:text-lead",
                centered ? "max-w-2xl" : "measure",
              )}
            >
              {intro}
            </div>
          )}
          {children}
        </div>
        {visual && (
          <div
            className={cn(
              // Follows the headline and introduction (globals.css "First-screen entrance").
              "animate-rise [animation-delay:300ms]",
              visualDesktopOnly && "hidden lg:block",
            )}
          >
            {visual}
          </div>
        )}
      </div>
    </Stage>
  );
}
