/**
 * @file Maps each inquiry pipeline stage to a status-label colour tone.
 *
 * What it does: gives every `Stage` (new, contacted, ... spam) a `StatusTone`.
 *
 * Why it exists: the inbox list and detail views show the stage as a coloured
 * label; keeping the mapping in one place keeps those views consistent. Only
 * "new" (needs attention) and "won" (a good outcome) stand out; the rest stay neutral.
 */
import type { StatusTone } from "@/components/ui/StatusLabel";
import type { Stage } from "@/lib/inbox-shared";

/** Tone used by `StatusLabel` for each stage. */
export const stageTone: Record<Stage, StatusTone> = {
  new: "brand",
  contacted: "neutral",
  qualified: "neutral",
  proposal: "neutral",
  won: "success",
  lost: "neutral",
  spam: "neutral",
};
