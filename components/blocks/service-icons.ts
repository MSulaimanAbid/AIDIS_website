import type { IconName } from "@/components/ui/Icon";
import type { ServiceSlug } from "@/content/services";

/** One icon per service, used wherever services appear as cards or links. */
export const serviceIcons: Record<ServiceSlug, IconName> = {
  ai: "assistant",
  software: "layers",
  web: "devices",
  analytics: "chart",
  automation: "workflow",
};
