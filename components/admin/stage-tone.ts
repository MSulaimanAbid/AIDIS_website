import type { StatusTone } from "@/components/ui/StatusLabel";
import type { Stage } from "@/lib/inbox-shared";

export const stageTone: Record<Stage, StatusTone> = {
  new: "brand",
  contacted: "neutral",
  qualified: "neutral",
  proposal: "neutral",
  won: "success",
  lost: "neutral",
  spam: "neutral",
};
