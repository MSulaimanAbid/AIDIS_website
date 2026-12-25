import Link from "next/link";
import type { ReactNode } from "react";
import { Stage } from "@/components/layout/Stage";
import { Eyebrow } from "@/components/ui/Section";
import { cn } from "@/lib/cn";

export type Crumb = { label: string; href?: string };

/** "Services / AI Development": where the page sits, in 14px secondary text. */
export function Breadcrumb({ items }: { items: readonly Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-x-2 text-small text-muted">
        {items.map((item, i) => (
          <li key={item.label} className="flex items-center gap-2">
            {i > 0 && (
              <span aria-hidden="true" className="text-faint">
                /
              </span>
            )}
            {item.href ? (
              <Link
                href={item.href}
                className="inline-flex min-h-11 items-center transition-colors duration-150 hover:text-ink"
              >
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-ink">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

const titleSizes = {
  /** Inner pages: 36 / 44 / 48 / 56px. */
  h1: "text-h1",
  /** About: the type-led "AIDIS", 72 / 96 / 112 / 128px. */
  wordmark: "text-wordmark",
  /** Full-screen heroes (Home, Services, Work): the shared fluid hero size (globals.css). */
  hero: "hero-title",
  /** About's wordmark in a full-screen hero: capped by the screen height. */
  "hero-wordmark": "text-wordmark hero-wordmark",
  /** A compact title for document pages and the 404: 36 / 44 / 40px. */
  compact: "text-h1 lg:text-[2.5rem] lg:leading-[3rem]",
} as const;

/** Text and visual columns from 1024px: `balanced` is 6/6, then 7/5 from 1280px; `wide` is 7/5. */
export const splits = {
  balanced: "lg:grid-cols-2 xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]",
  wide: "lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]",
} as const;

/**
 * Inner-page first screen with the page's single H1, on <Stage> (content height). Text sits left;
 * an optional `visual` sits right from 1024px and follows the text below that. `children` render
 * under the introduction (lists, actions). The text column's children rise in on load, 60ms apart
 * (globals.css .stage-stagger); the visual follows.
 */
export function PageHeader({
  breadcrumb,
  eyebrow,
  title,
  intro,
  visual,
  visualDesktopOnly = false,
  alignTop = false,
  split = "balanced",
  titleSize = "h1",
  fullScreen = false,
  className,
  children,
}: {
  breadcrumb?: readonly Crumb[];
  /** Quiet DM Mono line above the title (a status, a date). */
  eyebrow?: ReactNode;
  title: ReactNode;
  intro?: ReactNode;
  visual?: ReactNode;
  /** Hide the visual below 1024px (when the page shows it elsewhere on small screens). */
  visualDesktopOnly?: boolean;
  /** Top-align the text and visual columns instead of centring them. */
  alignTop?: boolean;
  split?: keyof typeof splits;
  titleSize?: keyof typeof titleSizes;
  /**
   * The shared full-screen hero (Home, About, Services, Work; globals.css .hero-screen). Below
   * 1024px its visual fills the space left under the actions instead of being hidden.
   */
  fullScreen?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <Stage labelledBy="page-title" tone="deep" fullScreen={fullScreen} className={className}>
      {/* minmax(0, 1fr): a wide illustration can never push the text column past the screen. */}
      <div
        className={cn(
          "hero-grid grid grid-cols-[minmax(0,1fr)] gap-8 md:gap-12",
          !!visual &&
            cn(
              splits[split],
              alignTop ? "lg:items-start" : "lg:items-center",
              "lg:gap-12 xl:gap-16",
            ),
        )}
      >
        <div className="stage-stagger flex min-w-0 flex-col items-start gap-5 md:gap-6">
          {breadcrumb && <Breadcrumb items={breadcrumb} />}
          {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
          <h1
            id="page-title"
            className={cn(titleSizes[titleSize], "text-ink", !visual && "max-w-4xl")}
          >
            {title}
          </h1>
          {intro && (
            <div
              className={cn(
                "measure text-lead text-muted",
                fullScreen && "hero-lead xl:text-lead-lg",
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
              "min-w-0 animate-rise [animation-delay:120ms]",
              // Full-screen heroes size the visual to the space left on small screens; the other
              // first screens hide it on phones so they fit (client request, 24 Dec 2026).
              fullScreen ? "hero-visual" : "max-md:hidden",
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

/** One primary action and at most one quiet link beside it; the row wraps as a group. */
export function HeaderActions({ children }: { children: ReactNode }) {
  return (
    <div className="flex w-full flex-col items-start gap-3 pt-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6">
      {children}
    </div>
  );
}
