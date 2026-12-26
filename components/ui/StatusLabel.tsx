/**
 * @file Small status tags (e.g. "Prototype", "In research", inbox stages).
 *
 * What it does: renders a short text tag in one of five tones, with an icon
 * for the semantic tones.
 *
 * Why it exists: statuses appear on project cards and in the admin inbox;
 * one component keeps them consistent and never relies on colour alone.
 */
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "./Icon";

/** The available tag colours. */
export type StatusTone = "neutral" | "brand" | "success" | "warning" | "danger";

/*
 * Quiet tags: 4px corners, Space Mono meta, sentence case. Neutral is a hairline outline, brand a
 * raised fill; the semantic tones use their toned foreground on their own dark background and
 * always carry an icon, so colour is never the only signal (roadmap §2).
 */
const tones: Record<StatusTone, { classes: string; icon?: IconName }> = {
  neutral: { classes: "border-line text-muted" },
  brand: { classes: "border-line bg-raised text-muted" },
  success: { classes: "border-success-fg/20 bg-success-bg text-success-fg", icon: "check" },
  warning: { classes: "border-warning-fg/20 bg-warning-bg text-warning-fg", icon: "warning" },
  danger: { classes: "border-danger-fg/20 bg-danger-bg text-danger-fg", icon: "error" },
};

/**
 * Small status tag. The text is always present; colour is never the only signal.
 *
 * Input: `children` (the status text), optional `tone` (default "neutral") and `className`.
 * Output: an inline `<span>` tag, with an icon for success, warning and danger.
 *
 * Why: readable for colour-blind visitors because the meaning is in the text and icon.
 */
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
        "inline-flex items-center gap-1 rounded-tag border px-2 py-0.5 font-mono text-meta",
        t.classes,
        className,
      )}
    >
      {t.icon && <Icon name={t.icon} className="size-3 shrink-0" />}
      {children}
    </span>
  );
}
