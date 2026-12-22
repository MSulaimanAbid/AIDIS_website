import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon } from "./Icon";

export type ButtonVariant =
  /** White button — the primary action. */
  | "primary"
  /** Same as `primary`; kept so existing first-screen markup reads clearly. */
  | "primary-on-deep"
  /** Lavender button — a softer second choice beside the white one. */
  | "lavender"
  /** Brand-purple button — reserved for the contact action in the header. */
  | "accent"
  /** Lavender-tinted translucent button — the secondary action. */
  | "secondary"
  /** Same as `secondary`. */
  | "secondary-on-deep";

export type ButtonSize = "sm" | "md" | "lg";

// Rounded rectangles (10px), not pills: calmer and closer to the colour reference.
const base =
  "group inline-flex items-center justify-center gap-2 rounded-control text-center font-semibold " +
  "transition-[background-color,border-color,color,box-shadow,translate] duration-200 ease-out " +
  "hover:-translate-y-px active:translate-y-px disabled:pointer-events-none disabled:opacity-60 aria-disabled:pointer-events-none aria-disabled:opacity-60";

const white =
  "border border-transparent bg-white text-night shadow-[0_10px_30px_-12px_rgb(185_154_255/0.5)] hover:bg-lavender-soft";
const tinted =
  "border border-lavender/50 bg-lavender/16 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.08)] hover:border-lavender/80 hover:bg-lavender/28";

// Filled variants carry a transparent border: Windows high-contrast mode drops backgrounds but
// draws the border, so the button keeps a visible edge.
const variants: Record<ButtonVariant, string> = {
  primary: white,
  "primary-on-deep": white,
  lavender: "border border-transparent bg-lavender text-night hover:bg-lavender-soft",
  // Hover purple #7A42BD keeps white text at 6.4:1.
  accent:
    "border border-transparent bg-primary text-white shadow-[0_6px_22px_-8px_rgb(143_94_230/0.8)] hover:bg-[#7a42bd]",
  secondary: tinted,
  "secondary-on-deep": tinted,
};

// 44px minimum touch target at every size (roadmap §10.3).
const sizes: Record<ButtonSize, string> = {
  sm: "min-h-11 px-4 text-[0.9375rem]",
  md: "min-h-12 px-5 text-label",
  lg: "min-h-13 px-6 text-label",
};

export function buttonClasses(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
  className?: string,
) {
  return cn(base, variants[variant], sizes[size], className);
}

type CommonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Adds a trailing arrow that nudges on hover. */
  arrow?: boolean;
  children: ReactNode;
};

function Content({ arrow, children }: Pick<CommonProps, "arrow" | "children">) {
  return (
    <>
      {children}
      {arrow && <Icon name="arrow-right" className="arrow-nudge size-4" />}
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

/** Inline text link with a clear underline treatment. */
export function TextLink({ className, ...rest }: ComponentProps<typeof Link>) {
  return (
    <Link
      className={cn(
        "font-semibold text-lavender underline decoration-lavender/40 decoration-2 underline-offset-4 transition-colors duration-160 hover:text-white hover:decoration-lavender",
        className,
      )}
      {...rest}
    />
  );
}
