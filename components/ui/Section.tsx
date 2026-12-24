import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { SectionTag } from "./Window";

export type SectionTone = "night" | "deep";

/**
 * Page section on the shared rhythm (globals.css [data-rhythm]), labelled by its heading for
 * landmark navigation. `tone="deep"` makes it a full-width deep-purple band (concept video: the
 * sections alternate between near-black and deep purple). Its content fades and rises into place
 * the first time it scrolls into view (RevealObserver).
 */
export function Section({
  id,
  labelledBy,
  tone,
  className,
  innerClassName,
  reveal = true,
  children,
}: {
  id?: string;
  labelledBy?: string;
  /** Older callers pass "light" or "tinted"; only "deep" (and "night") change the fill. */
  tone?: SectionTone | "light" | "tinted";
  className?: string;
  innerClassName?: string;
  /** Turn the scroll reveal off (e.g. when the content reveals its own parts). */
  reveal?: boolean;
  children: ReactNode;
}) {
  const band = tone === "deep" || tone === "night";
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      data-rhythm
      data-tone={band ? tone : undefined}
      className={cn(
        tone === "deep" && "screen-grid on-deep",
        tone === "night" && "on-night",
        className,
      )}
    >
      <div className={cn("container-site", innerClassName)} data-reveal={reveal ? "" : undefined}>
        {children}
      </div>
    </section>
  );
}

/** The small pixel label above a heading ("What we do"). */
export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <SectionTag className={className}>{children}</SectionTag>;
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
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2 id={id} className={cn("max-w-[48rem] text-h2 text-ink", titleClassName)}>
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
