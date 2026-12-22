import type { ReactNode, Ref } from "react";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "./Icon";

type AlertTone = "info" | "success" | "warning" | "error";

const tones: Record<AlertTone, { classes: string; icon: IconName }> = {
  info: { classes: "border-lavender/40 bg-lavender/[0.07] text-ink", icon: "info" },
  success: { classes: "border-success-fg/30 bg-success-bg text-success-fg", icon: "check" },
  warning: { classes: "border-warning-fg/30 bg-warning-bg text-warning-fg", icon: "warning" },
  error: { classes: "border-danger-fg/30 bg-danger-bg text-danger-fg", icon: "error" },
};

/**
 * Inline message. Pass `role="alert"` only for urgent, newly-inserted errors; use `role="status"`
 * for polite updates. Static notices need no role.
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
      className={cn("flex gap-3 rounded-card border p-4", t.classes, className)}
    >
      <Icon name={t.icon} className="mt-0.5 size-5 shrink-0" />
      <div className="text-label">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={title ? "mt-1" : undefined}>{children}</div>}
      </div>
    </div>
  );
}
