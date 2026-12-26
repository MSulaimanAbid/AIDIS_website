/**
 * @file Inline message box for info, success, warning and error notices.
 *
 * What it does: renders an icon, an optional title and a message in the
 * colours of the chosen tone.
 *
 * Why it exists: forms and admin pages need consistent, accessible messages;
 * callers choose the ARIA role so screen readers announce only what is urgent.
 */
import type { ReactNode, Ref } from "react";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "./Icon";

/** The four kinds of message. */
type AlertTone = "info" | "success" | "warning" | "error";

// Flat and semantic: the tone's text colour on its own dark fill, a 1px border at 30% of the text
// colour, 10px corners and an 18px icon. Information is neutral (no lavender wash).
const tones: Record<AlertTone, { classes: string; icon: IconName; iconClass?: string }> = {
  info: { classes: "border-line-strong bg-raised text-ink", icon: "info", iconClass: "text-muted" },
  success: { classes: "border-success-fg/30 bg-success-bg text-success-fg", icon: "check" },
  warning: { classes: "border-warning-fg/30 bg-warning-bg text-warning-fg", icon: "warning" },
  error: { classes: "border-danger-fg/30 bg-danger-bg text-danger-fg", icon: "error" },
};

/**
 * Inline message. Pass `role="alert"` only for urgent, newly-inserted errors; use `role="status"`
 * for polite updates. Static notices need no role.
 *
 * Input: optional `tone` (default "info"), `title`, `children` (the message),
 * `role`, `className`, `id`, `tabIndex` and `ref` (e.g. so a form can move focus to it).
 * Output: a `<div>` with the tone's icon, title and message.
 *
 * Why: one accessible message component for every notice on the site.
 */
export function Alert({
  tone = "info",
  title,
  children,
  role,
  className,
  id,
  tabIndex,
  ref,
}: {
  tone?: AlertTone;
  title?: ReactNode;
  children?: ReactNode;
  role?: "alert" | "status";
  className?: string;
  id?: string;
  tabIndex?: number;
  ref?: Ref<HTMLDivElement>;
}) {
  const t = tones[tone];
  return (
    <div
      ref={ref}
      role={role}
      id={id}
      tabIndex={tabIndex}
      className={cn("flex gap-3 border-2 p-4", t.classes, className)}
    >
      <Icon name={t.icon} className={cn("mt-0.5 size-4.5 shrink-0", t.iconClass)} />
      <div
        // Title (optional) and message; the message gets a small top gap only when a title is present.
        className="min-w-0 text-label"
      >
        {title && <p className="font-medium">{title}</p>}
        {children && <div className={title ? "mt-1" : undefined}>{children}</div>}
      </div>
    </div>
  );
}
