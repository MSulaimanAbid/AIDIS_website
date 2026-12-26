/**
 * @file Retro software window pieces: the window, its title bar, the card bar and the section tag.
 *
 * What it does: draws the outlined, shadowed "app window" look used across the
 * site and its decorative title bars.
 *
 * Why it exists: the whole site uses this retro window motif (concept video),
 * so it is defined once and reused by cards, frames and panels.
 */
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { PixelCross } from "./PixelIcons";

/** Window body colour: cream (dark text on cream) or dark panel. */
export type WindowTone = "cream" | "dark";

/**
 * Retro software window (concept video): a 2px outline, a purple title bar with a square close box
 * and a centred label tab, and a solid pixel shadow. `cream` windows redefine the colour tokens for
 * their contents (globals.css .on-cream), so text, links and fields inside read dark on cream.
 * The title bar is decoration; give the content its own heading.
 *
 * Input: `children`, optional `label` (title bar text), `tone` (default "cream"),
 * `as` (element; default "div"), `barRight`, `shadow` (default true),
 * `className` and `bodyClassName`.
 * Output: the chosen element with a title bar and a body.
 *
 * Why: wraps any content in the site's signature window style.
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

/**
 * The title bar alone (also used by stacked, inert windows).
 *
 * Input: optional `label` (centred tab text) and `right` (decoration at the right end).
 * Output: an aria-hidden bar with a close box, the label tab and the right-hand slot.
 *
 * Why: purely decorative, so screen readers skip it; content supplies its own heading.
 */
export function WindowBar({ label, right }: { label?: string; right?: ReactNode }) {
  return (
    <div aria-hidden="true" className="window-bar">
      <span className="window-box" />
      <span className="flex min-w-0 flex-1 justify-center">
        {label && <span className="window-tab">{label}</span>}
      </span>
      {
        // Without right-hand decoration, a small spacer keeps the label visually centred.
        right ?? <span className="w-3 shrink-0" />
      }
    </div>
  );
}

/**
 * The small lavender bar on service cards: three dots left, a cross right.
 *
 * Input: none.
 * Output: an aria-hidden decorative bar.
 *
 * Why: gives cards the same app-window feel as the larger windows.
 */
export function CardBar() {
  return (
    <div aria-hidden="true" className="window-bar window-bar-card justify-between">
      <span className="window-dots">
        <span />
        <span />
        <span />
      </span>
      <PixelCross />
    </div>
  );
}

/**
 * Section label in the concept's style: a small lavender square, then "What we do" in pixel
 * capitals. (The decorative "[ 02 ]" section numbers were removed on 24 Dec 2026.)
 *
 * Input: `children` (the label text) and optional `className`.
 * Output: a `<p>` with a decorative square and the label.
 *
 * Why: the small label above headings that names each section.
 */
export function SectionTag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn("flex items-center gap-2 pixel text-pixel text-lavender", className)}>
      <span aria-hidden="true" className="size-2.5 shrink-0 bg-lavender-fill" />
      <span>{children}</span>
    </p>
  );
}
