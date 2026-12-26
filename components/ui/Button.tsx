/**
 * @file The site's pixel-style buttons and text links.
 *
 * What it does: exports class builders (`buttonClasses`, `textLinkClasses`)
 * and the components `Button`, `ButtonLink` and `TextLink`.
 *
 * Why it exists: every action on the site should look and behave the same
 * (variants, sizes, 44px touch targets), whether it is a link or a button.
 */
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

/** The button looks; older names map onto the three current ones. */
export type ButtonVariant =
  /** Lavender fill, dark label: the one primary action on a screen ("Start a project"). */
  | "primary"
  /** Dark fill with a cream outline: the second choice beside the primary ("Explore our work"). */
  | "secondary"
  /** Cream fill with a dark outline: the header action and actions inside cards and windows. */
  | "cream"
  /** Older names, kept so existing markup reads the same. */
  | "primary-on-deep"
  | "accent"
  | "lavender"
  | "secondary-on-deep";

/** `sm` is the header action (44px), `md` 44px, `lg` 48px (full width below 640px). */
export type ButtonSize = "sm" | "md" | "lg";

// Pixel buttons (concept video): Silkscreen label, square corners, 2px outline and a solid purple
// shadow. Hover lifts 1px as the shadow grows; a press sinks into it (globals.css .btn-px).
const base =
  "btn-px pixel inline-flex items-center justify-center gap-2 border-2 text-center whitespace-nowrap " +
  "disabled:pointer-events-none disabled:opacity-60 aria-disabled:pointer-events-none aria-disabled:opacity-60";

// Colour classes for each of the three looks.
const primary = "border-outline bg-lavender-fill text-lavender-ink hover:bg-lavender-fill-hover";
const secondary = "border-cream bg-night text-cream hover:bg-raised";
const cream = "border-outline bg-cream text-cream-ink hover:bg-white";

// Older variant names point at the same classes, so existing markup keeps working.
const variants: Record<ButtonVariant, string> = {
  primary,
  "primary-on-deep": primary,
  accent: primary,
  lavender: primary,
  secondary,
  "secondary-on-deep": secondary,
  cream,
};

// 44px minimum touch target at every size (roadmap §10.3).
const sizes: Record<ButtonSize, string> = {
  sm: "min-h-11 px-4 text-pixel",
  md: "min-h-11 px-5 text-pixel",
  // Full width on phones, where a long label may wrap rather than push past the screen edge.
  lg: "min-h-12 px-6 text-pixel md:text-[0.8125rem] max-sm:w-full max-sm:px-4 max-sm:py-3 max-sm:whitespace-normal",
};

/**
 * Builds the class list for a button-looking element.
 *
 * Input: `variant` (default "primary"), `size` (default "md") and optional extra `className`.
 * Output: one merged class string.
 *
 * Why: lets non-button elements (e.g. other link types) look exactly like a button.
 */
export function buttonClasses(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
  className?: string,
) {
  return cn(base, variants[variant], sizes[size], className);
}

// The ▸ lives with the other pixel glyphs; re-exported here, where most callers import it.
export { PixelArrow } from "./PixelIcons";
import { PixelArrow } from "./PixelIcons";

/** Props shared by `Button` and `ButtonLink`. */
type CommonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Adds the trailing pixel arrow. */
  arrow?: boolean;
  children: ReactNode;
};

/**
 * The inside of a button: its label plus the optional arrow.
 *
 * Input: `children` (the label) and `arrow` (whether to add the pixel arrow).
 * Output: the label followed by `PixelArrow` when `arrow` is true.
 *
 * Why: shared by `Button` and `ButtonLink` so both render the label the same way.
 */
function Content({ arrow, children }: Pick<CommonProps, "arrow" | "children">) {
  return (
    <>
      {children}
      {arrow && <PixelArrow />}
    </>
  );
}

/**
 * A Next.js link styled as a button.
 *
 * Input: `variant`, `size`, `arrow`, `className`, `children` and any `Link` props (e.g. `href`).
 * Output: a `<Link>` with button classes.
 *
 * Why: navigation must be a real link (for opening in new tabs, crawlers), even
 * when it looks like a button.
 */
export function ButtonLink({
  variant,
  size,
  arrow,
  className,
  children,
  ...rest
}: CommonProps & Omit<ComponentProps<typeof Link>, "children">) {
  return (
    <Link className={buttonClasses(variant, size, className)} {...rest}>
      <Content arrow={arrow}>{children}</Content>
    </Link>
  );
}

/**
 * A native `<button>` in the site's pixel style.
 *
 * Input: `variant`, `size`, `arrow`, `className`, `children`, `type` (default
 * "button") and any other button props.
 * Output: a `<button>` element.
 *
 * Why: defaulting `type` to "button" stops buttons inside forms from
 * submitting the form by accident.
 */
export function Button({
  variant,
  size,
  arrow,
  className,
  children,
  type = "button",
  ...rest
}: CommonProps & Omit<ComponentProps<"button">, "children">) {
  return (
    <button type={type} className={buttonClasses(variant, size, className)} {...rest}>
      <Content arrow={arrow}>{children}</Content>
    </button>
  );
}

/**
 * Lavender text link, underlined. Inside a sentence it stays inline; a `standalone` link (on its
 * own line, beside a button) gets a 44px hit area and the pixel label style.
 *
 * Input: `standalone` (default false).
 * Output: the class string for a text link.
 */
export const textLinkClasses = (standalone = false) =>
  cn(
    "font-medium text-lavender underline decoration-2 underline-offset-4 transition-colors duration-150 hover:text-lavender-hover",
    standalone && "pixel inline-flex min-h-11 items-center text-pixel decoration-lavender/60",
    !standalone && "decoration-lavender/40",
  );

/**
 * A lavender, underlined Next.js link.
 *
 * Input: any `Link` props, plus `standalone` (bigger hit area, pixel style) and `className`.
 * Output: a `<Link>` with text-link classes.
 *
 * Why: quiet secondary actions and in-text links share one consistent style.
 */
export function TextLink({
  className,
  standalone = false,
  ...rest
}: ComponentProps<typeof Link> & { standalone?: boolean }) {
  return <Link className={cn(textLinkClasses(standalone), className)} {...rest} />;
}
