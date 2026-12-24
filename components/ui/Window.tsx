import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type WindowTone = "cream" | "dark";

/**
 * Retro software window (concept video): a 2px outline, a purple title bar with a square close box
 * and a centred label tab, and a solid pixel shadow. `cream` windows redefine the colour tokens for
 * their contents (globals.css .on-cream), so text, links and fields inside read dark on cream.
 * The title bar is decoration; give the content its own heading.
 */
export function Window({
  label,
  tone = "cream",
  as: Tag = "div",
  barRight,
  shadow = true,
  className,
  bodyClassName,
  children,
}: {
  /** The label in the title bar tab, e.g. "NEW_PROJECT.EXE". Decorative. */
  label?: string;
  tone?: WindowTone;
  as?: "div" | "section" | "article" | "li" | "aside";
  /** Optional decoration at the right end of the title bar. */
  barRight?: ReactNode;
  shadow?: boolean;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}) {
  return (
    <Tag
      className={cn(
        "window flex min-w-0 flex-col",
        tone === "cream" ? "on-cream" : "on-panel",
        !shadow && "shadow-none",
        className,
      )}
    >
      <WindowBar label={label} right={barRight} />
      <div className={cn("min-w-0 flex-1", bodyClassName)}>{children}</div>
    </Tag>
  );
}

/** The title bar alone (also used by stacked, inert windows). */
export function WindowBar({ label, right }: { label?: string; right?: ReactNode }) {
  return (
    <div aria-hidden="true" className="window-bar">
      <span className="window-box" />
      <span className="flex min-w-0 flex-1 justify-center">
        {label && <span className="window-tab">{label}</span>}
      </span>
      {right ?? <span className="w-3 shrink-0" />}
    </div>
  );
}

/** The small lavender bar on service cards: three dots left, a cross right. */
export function CardBar() {
  return (
    <div aria-hidden="true" className="window-bar window-bar-card justify-between">
      <span className="window-dots">
        <span />
        <span />
        <span />
      </span>
      <svg viewBox="0 0 7 7" className="size-2" shapeRendering="crispEdges">
        <path
          d="M0 0h1v1h1v1h1v1h1V2h1V1h1V0h1v1H6v1H5v1H4v1h1v1h1v1h1v1H6V6H5V5H4V4H3v1H2v1H1v1H0V6h1V5h1V4h1V3H2V2H1V1H0z"
          fill="currentColor"
        />
      </svg>
    </div>
  );
}

/**
 * Section label in the concept's style: a small lavender square, then "What we do" in pixel
 * capitals. (The decorative "[ 02 ]" section numbers were removed on 24 Dec 2026.)
 */
export function SectionTag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn("flex items-center gap-2 pixel text-pixel text-lavender", className)}>
      <span aria-hidden="true" className="size-2.5 shrink-0 bg-lavender-fill" />
      <span>{children}</span>
    </p>
  );
}
