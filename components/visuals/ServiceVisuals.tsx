import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { exceptionsFirst, reconcile, sampleOrders, samplePayments } from "@/lib/demos/order-review";
import type { ReviewRow } from "@/lib/demos/order-review";
import { formatPKR } from "@/lib/format";
import type { ServiceSlug } from "@/content/services";
import { BookFlowVisual, Canvas, Chip, RetailVisual, ScentHuntVisual } from "./ProjectVisuals";

/*
 * Page-header illustrations for the five services. Three reuse the matching prototype's picture;
 * Automation is drawn from the order-review sample data; Web Development is a fictional order
 * status screen. All decorative and hidden from assistive technology.
 */

export function reviewChip(r: ReviewRow) {
  switch (r.status) {
    case "matched":
      return <Chip tone="ok">Matched</Chip>;
    case "short":
      return <Chip tone="warn">Short by {formatPKR(r.difference ?? 0)}</Chip>;
    case "over":
      return <Chip tone="warn">Over by {formatPKR(Math.abs(r.difference ?? 0))}</Chip>;
    case "missing-payment":
      return <Chip tone="warn">No payment record</Chip>;
    case "duplicate":
      return <Chip tone="warn">Duplicate ID</Chip>;
  }
}

/** Automation: orders compared with courier payments, exceptions listed first. */
export function AutomationVisual() {
  const { rows, summary } = reconcile(sampleOrders, samplePayments);
  const shown = exceptionsFirst(rows).slice(0, 4);
  return (
    <Canvas>
      <p className="text-xs font-semibold tracking-[0.06em] text-on-deep-muted uppercase">
        {summary.matchedCount} matched · {summary.exceptionCount} to review
      </p>
      {shown.map((r, i) => (
        <div
          key={`${r.orderId}-${i}`}
          className="flex items-center justify-between gap-3 rounded-lg border border-deep-700 bg-deep-800/90 px-3.5 py-2.5"
        >
          <span className="min-w-0 truncate text-white">
            <span className="font-semibold">Order {r.orderId}</span>
            <span className="text-on-deep-muted"> · {formatPKR(r.expected)}</span>
          </span>
          {reviewChip(r)}
        </div>
      ))}
    </Canvas>
  );
}

const trackingSteps = ["Placed", "Packed", "On its way", "Delivered"] as const;

/** Web Development: a phone showing a fictional order-status page. */
export function WebVisual() {
  const current = 2;
  return (
    <Canvas className="items-center">
      <div className="w-[62%] max-w-[15rem] rounded-[1.5rem] border border-deep-700 bg-deep-800 p-2.5 shadow-raised">
        <div className="rounded-[1.1rem] bg-surface p-4 text-ink">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line" />
          <p className="text-xs font-semibold text-lavender">Sample store</p>
          <p className="mt-0.5 font-semibold text-white">Your order</p>
          <div className="mt-3 flex flex-col gap-2.5">
            {trackingSteps.map((step, i) => (
              <div key={step} className="flex items-center gap-2.5 text-xs">
                <span
                  className={cn(
                    "grid size-4 shrink-0 place-items-center rounded-full",
                    i < current && "bg-primary",
                    i === current && "bg-lavender ring-2 ring-lavender",
                    i > current && "border border-line bg-surface",
                  )}
                >
                  {i < current && <span className="block size-1.5 rounded-full bg-white" />}
                </span>
                <span className={cn(i > current ? "text-muted" : "font-semibold text-white")}>
                  {step}
                </span>
              </div>
            ))}
          </div>
          <span className="mt-4 block rounded-md bg-deep py-1.5 text-center text-xs font-semibold text-white">
            Track order
          </span>
        </div>
      </div>
    </Canvas>
  );
}

const storeItems = [
  { name: "Cotton kurta", tone: "bg-lavender" },
  { name: "Leather sandals", tone: "bg-primary-300" },
  { name: "Clay mug set", tone: "bg-lavender-100" },
  { name: "Wool shawl", tone: "bg-primary-400" },
] as const;

/** Web Development example: a fictional online store on a computer screen. Light surface. */
export function WebStoreVisual() {
  return (
    <div aria-hidden="true" className="bg-surface p-5 text-ink md:p-6">
      <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
        <span className="font-semibold text-white">Sample store</span>
        <span className="flex items-center gap-3 text-xs text-muted">
          <span>New in</span>
          <span>Collections</span>
          <span className="rounded-full bg-deep px-2.5 py-1 font-semibold text-white">
            Cart · 2
          </span>
        </span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {storeItems.map((item) => (
          <div key={item.name} className="flex flex-col gap-2">
            <span className={cn("block aspect-square rounded-lg", item.tone)} />
            <span className="text-xs font-semibold text-white">{item.name}</span>
            <span className="h-1.5 w-10 rounded-full bg-line" />
          </div>
        ))}
      </div>
    </div>
  );
}

export const serviceVisuals: Record<ServiceSlug, () => ReactNode> = {
  ai: ScentHuntVisual,
  software: BookFlowVisual,
  web: WebVisual,
  analytics: RetailVisual,
  automation: AutomationVisual,
};
