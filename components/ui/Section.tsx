import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type SectionTone = "light" | "tinted" | "deep";

// Sections are transparent over the shared page backdrop (SiteChrome), so no section ends on a
// hard horizontal edge. The tone names stay for older callers; they no longer change the fill.
const tones: Record<SectionTone, string> = {
  light: "",
  tinted: "",
  deep: "text-white",
};

/**
 * Page section with consistent vertical rhythm (64px on phones / 80px from 768px), labelled by its
 * heading for landmark navigation.
 */
export function Section({
  id,
  labelledBy,
  tone = "light",
  className,
  children,
}: {
  id?: string;
  labelledBy?: string;
  tone?: SectionTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={cn("py-16 md:py-20", tones[tone], className)}
    >
      <div className="container-site" data-reveal>
        {children}
      </div>
    </section>
  );
}

/** `onDeep` is accepted for older callers; eyebrows are lavender on every (dark) surface. */
export function Eyebrow({ children }: { children: ReactNode; onDeep?: boolean }) {
  return (
    <p
      className={cn("text-sm leading-5 font-semibold tracking-[0.08em] uppercase", "text-lavender")}
    >
      {children}
    </p>
  );
}

/** Eyebrow + H2 + intro. `id` goes on the H2 so the parent Section can reference it. */
export function SectionHeading({
  id,
  eyebrow,
  title,
  intro,
  onDeep = false,
  align = "start",
  className,
  titleClassName,
}: {
  id: string;
  eyebrow?: ReactNode;
  title: ReactNode;
  intro?: ReactNode;
  onDeep?: boolean;
  align?: "start" | "center";
  className?: string;
  /** Extra classes for the heading, e.g. a smaller size on phones for a long question. */
  titleClassName?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-5",
        align === "center" && "mx-auto items-center text-center",
        className,
      )}
    >
      {eyebrow && <Eyebrow onDeep={onDeep}>{eyebrow}</Eyebrow>}
      <h2
        id={id}
        className={cn(
          "measure text-title-sm font-medium text-balance text-white md:text-title",
          titleClassName,
        )}
      >
        {/* Lifts out of a mask when its section scrolls into view (RevealObserver). */}
        <span className="reveal-mask">
          <span data-reveal-line className="block">
            {title}
          </span>
        </span>
      </h2>
      {intro && (
        <p
          className={cn(
            "measure text-body md:text-lead",
            onDeep ? "text-on-deep-muted" : "text-muted",
          )}
        >
          {intro}
        </p>
      )}
    </div>
  );
}
