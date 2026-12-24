import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Page section on the shared rhythm (globals.css [data-rhythm]: 64px between sections on phones,
 * 80px from 768px, 96px from 1024px), labelled by its heading for landmark navigation. Its content
 * fades and rises 8px into place the first time it scrolls into view (RevealObserver).
 * `tone` is accepted for older callers and no longer changes the fill.
 */
export function Section({
  id,
  labelledBy,
  className,
  innerClassName,
  reveal = true,
  children,
}: {
  id?: string;
  labelledBy?: string;
  tone?: "light" | "tinted" | "deep";
  className?: string;
  innerClassName?: string;
  /** Turn the scroll reveal off (e.g. when the content reveals its own parts). */
  reveal?: boolean;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={labelledBy} data-rhythm className={className}>
      <div className={cn("container-site", innerClassName)} data-reveal={reveal ? "" : undefined}>
        {children}
      </div>
    </section>
  );
}

/**
 * Quiet DM Mono line above a heading, for context the heading does not already give (a count, a
 * category). Sentence case, never uppercase.
 */
export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("font-mono text-meta text-faint", className)}>{children}</p>;
}

/**
 * Optional eyebrow, the H2 and an optional introduction. `id` goes on the H2 so the parent
 * Section can reference it.
 */
export function SectionHeading({
  id,
  eyebrow,
  title,
  intro,
  align = "start",
  className,
  titleClassName,
}: {
  id: string;
  eyebrow?: ReactNode;
  title: ReactNode;
  intro?: ReactNode;
  /** Accepted for older callers; headings look the same on every surface. */
  onDeep?: boolean;
  align?: "start" | "center";
  className?: string;
  titleClassName?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4",
        align === "center" && "mx-auto items-center text-center",
        className,
      )}
    >
      {eyebrow && <Eyebrow className="-mb-1">{eyebrow}</Eyebrow>}
      <h2 id={id} className={cn("max-w-[40rem] text-h2 text-ink", titleClassName)}>
        {title}
      </h2>
      {intro && <p className="measure text-body text-muted md:text-lead">{intro}</p>}
    </div>
  );
}

/** Heading block with a link aligned to its right from 768px (e.g. "All services"). */
export function HeadingRow({ children, link }: { children: ReactNode; link?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between md:gap-8">
      {children}
      {link && <div className="shrink-0">{link}</div>}
    </div>
  );
}
