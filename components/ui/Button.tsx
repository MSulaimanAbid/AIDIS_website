import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon } from "./Icon";

export type ButtonVariant =
  /** Brand purple with white text: the one primary action on a screen. */
  | "primary"
  /** Raised neutral with a hairline: the second choice beside the primary, and the header action. */
  | "secondary"
  /** Older names, kept so existing markup reads the same: resolve to the two variants above. */
  | "primary-on-deep"
  | "accent"
  | "lavender"
  | "secondary-on-deep";

/** `sm` is the header action (44px), `md` 44px, `lg` 48px (full width below 640px). */
export type ButtonSize = "sm" | "md" | "lg";

// 10px corners and a hard offset shadow (RetroUI-inspired, no blur, no glow): on hover the button
// lifts 1px and the shadow grows by 1px; a press sinks it into the shadow. Reduced motion keeps
// the colour and shadow change without moving. Labels stay on one line and a row of actions wraps
// as a group, except a full-width large button on phones.
const base =
  "inline-flex items-center justify-center gap-2 rounded-control border text-center font-medium whitespace-nowrap " +
  "transition-[background-color,border-color,color,box-shadow,translate] duration-150 ease-out " +
  "hover:-translate-px active:translate-px motion-reduce:hover:translate-none motion-reduce:active:translate-none " +
  "disabled:pointer-events-none disabled:opacity-60 aria-disabled:pointer-events-none aria-disabled:opacity-60";

// Primary keeps a transparent border: Windows high-contrast mode drops backgrounds but draws the
// border, so the button keeps a visible edge. Hover #7640B7 keeps white text at 7.0:1.
const primary =
  "border-transparent bg-primary text-white shadow-hard-primary hover:bg-primary-hover hover:shadow-hard-primary-hover active:bg-primary-press active:shadow-hard-primary-press";
const secondary =
  "border-line-strong bg-raised text-ink shadow-hard-secondary hover:bg-overlay hover:shadow-hard-secondary-hover active:bg-overlay active:shadow-hard-secondary-press";

const variants: Record<ButtonVariant, string> = {
  primary,
  "primary-on-deep": primary,
  accent: primary,
  lavender: primary,
  secondary,
  "secondary-on-deep": secondary,
};

// 44px minimum touch target at every size (roadmap §10.3).
const sizes: Record<ButtonSize, string> = {
  sm: "min-h-11 px-4 text-[0.9375rem] leading-6",
  md: "min-h-11 px-5 text-label",
  // Full width on phones, where a long label may wrap rather than push past the screen edge.
  lg: "min-h-12 px-6 text-label max-sm:w-full max-sm:px-4 max-sm:py-3 max-sm:whitespace-normal",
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
  /** Adds a trailing arrow. */
  arrow?: boolean;
  children: ReactNode;
};

function Content({ arrow, children }: Pick<CommonProps, "arrow" | "children">) {
  return (
    <>
      {children}
      {arrow && <Icon name="arrow-right" className="size-4.5" />}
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
 * Lavender text link, underlined at 40%. Inside a sentence it stays inline; a `standalone` link
 * (on its own line, beside a button) gets a 44px hit area.
 */
export const textLinkClasses = (standalone = false) =>
  cn(
    "font-medium text-lavender underline decoration-lavender/40 decoration-1 underline-offset-4 transition-colors duration-150 hover:text-ink hover:decoration-ink/60",
    standalone && "inline-flex min-h-11 items-center",
  );

export function TextLink({
  className,
  standalone = false,
  ...rest
}: ComponentProps<typeof Link> & { standalone?: boolean }) {
  return <Link className={cn(textLinkClasses(standalone), className)} {...rest} />;
}
