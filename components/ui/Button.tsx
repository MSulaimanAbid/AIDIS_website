import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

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

const primary = "border-outline bg-lavender-fill text-lavender-ink hover:bg-lavender-fill-hover";
const secondary = "border-cream bg-night text-cream hover:bg-raised";
const cream = "border-outline bg-cream text-cream-ink hover:bg-white";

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

export function buttonClasses(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
  className?: string,
) {
  return cn(base, variants[variant], sizes[size], className);
}

/** The ▸ after a button label: a small solid pixel triangle. */
export function PixelArrow({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 6 8"
      aria-hidden="true"
      focusable="false"
      className={cn("h-2.5 w-2 shrink-0", className)}
      shapeRendering="crispEdges"
    >
      <path d="M0 0h2v1h1v1h1v1h1v2H4v1H3v1H2v1H0z" fill="currentColor" />
    </svg>
  );
}

type CommonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Adds the trailing pixel arrow. */
  arrow?: boolean;
  children: ReactNode;
};

function Content({ arrow, children }: Pick<CommonProps, "arrow" | "children">) {
  return (
    <>
      {children}
      {arrow && <PixelArrow />}
    </>
  );
}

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
 */
export const textLinkClasses = (standalone = false) =>
  cn(
    "font-medium text-lavender underline decoration-2 underline-offset-4 transition-colors duration-150 hover:text-lavender-hover",
    standalone && "pixel inline-flex min-h-11 items-center text-pixel decoration-lavender/60",
    !standalone && "decoration-lavender/40",
  );

export function TextLink({
  className,
  standalone = false,
  ...rest
}: ComponentProps<typeof Link> & { standalone?: boolean }) {
  return <Link className={cn(textLinkClasses(standalone), className)} {...rest} />;
}
