import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "./Icon";

export type StatusTone = "neutral" | "brand" | "success" | "warning" | "danger";

const tones: Record<StatusTone, { classes: string; icon?: IconName }> = {
  neutral: { classes: "bg-white/5 text-muted ring-white/12" },
  brand: { classes: "bg-lavender/12 text-lavender ring-lavender/35" },
  success: { classes: "bg-success-bg text-success-fg ring-success-fg/25", icon: "check" },
  // Warnings always pair colour with an icon and text (roadmap §2).
  warning: { classes: "bg-warning-bg text-warning-fg ring-warning-fg/25", icon: "warning" },
  danger: { classes: "bg-danger-bg text-danger-fg ring-danger-fg/25", icon: "error" },
};

/** Small status pill — text is always present, colour is never the only signal. */
export function StatusLabel({
  tone = "neutral",
  children,
  className,
}: {
  tone?: StatusTone;
  children: ReactNode;
  className?: string;
}) {
  const t = tones[tone];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm leading-5 font-semibold ring-1 ring-inset",
        t.classes,
        className,
      )}
    >
      {t.icon && <Icon name={t.icon} className="size-3.5" />}
      {children}
    </span>
  );
}
