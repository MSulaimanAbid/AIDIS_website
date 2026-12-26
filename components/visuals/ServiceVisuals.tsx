/**
 * @file Page-header illustrations for the five services.
 *
 * What it does: drawn flat: neutral surface steps and hairlines, figures and IDs in Space Mono,
 * no glow or gradient. Three reuse the matching prototype's picture; Automation is drawn from
 * the order-review sample data; Web Development is a fictional order status screen. Also a
 * fictional store screen (WebStoreVisual).
 *
 * Why it exists: every service page needs a header picture tied to real demo data where one
 * exists. All decorative and hidden from assistive technology.
 */
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { exceptionsFirst, reconcile, sampleOrders, samplePayments } from "@/lib/demos/order-review";
import type { ReviewRow } from "@/lib/demos/order-review";
import { formatPKR } from "@/lib/format";
import type { ServiceSlug } from "@/content/services";
import { BookFlowVisual, Canvas, Chip, RetailVisual, ScentHuntVisual } from "./ProjectVisuals";

/**
 * The tag for one reviewed order.
 *
 * Input: `r`, a reconciled order row.
 * Output: a Chip, neutral for "Matched", warning (with the amount where relevant) otherwise.
 *
 * Why: maps each match status to the same wording the order review demo uses.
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

/**
 * Automation: orders compared with courier payments, exceptions listed first. Rows on hairlines
 * like the prototype pictures; the first exception carries the marker bar, matched orders sit back.
 *
 * Input: none. Output: a Canvas with a summary line and the first four rows.
 */
export function AutomationVisual() {
  const { rows, summary } = reconcile(sampleOrders, samplePayments);
  // Exceptions first, then matched; only four rows fit the picture.
  const shown = exceptionsFirst(rows).slice(0, 4);
  return (
    <Canvas>
      <p className="font-mono text-meta text-muted">
        {summary.matchedCount} matched · {summary.exceptionCount} to review
      </p>
      <div className="border-t border-line">
        {shown.map((r, i) => {
          const matched = r.status === "matched";
          return (
            <div
              key={`${r.orderId}-${i}`}
              data-card-row
              style={{ "--i": i } as CSSProperties}
              className={cn(
                "flex items-center justify-between gap-3 border-b border-line py-3 pl-4",
                i === 0 && !matched && "marker-y",
                matched && "text-faint",
              )}
            >
              <span className="min-w-0 truncate font-mono">
                <span className={matched ? "text-faint" : "text-muted"}>{r.orderId}</span>
                {/* Narrow canvas: the tag carries the difference, so the amount steps aside. */}
                <span className="ml-3 hidden @min-[19rem]:inline">{formatPKR(r.expected)}</span>
              </span>
              {reviewChip(r)}
            </div>
          );
        })}
      </div>
    </Canvas>
  );
}

/** The order tracking steps shown on the fictional phone screen. */
const trackingSteps = ["Placed", "Packed", "On its way", "Delivered"] as const;

/**
 * Web Development: a phone showing a fictional order-status page. Done steps are neutral; the
 * current step is the one lavender highlight.
 *
 * Input: none. Output: a Canvas with a phone frame, the steps and a "Track order" button shape.
 */
export function WebVisual() {
  // Index of the current step ("On its way"); earlier steps are done, later ones are pending.
  const current = 2;
  return (
    <Canvas className="items-center">
      {/* 20px outer corners, 8px padding: the screen inside takes 12px corners. */}
      <div className="w-[62%] max-w-60 rounded-panel border border-line-strong bg-raised p-2">
        <div className="rounded-xl border border-line bg-surface p-4 text-ink">
          <p className="font-mono text-meta text-faint">Sample store</p>
          <p className="mt-1 font-medium text-ink">Your order</p>
          <ol className="mt-4 flex flex-col gap-3">
            {trackingSteps.map((step, i) => (
              <li
                key={step}
                data-card-row
                style={{ "--i": i } as CSSProperties}
                className="flex items-center gap-3"
              >
                <span
                  className={cn(
                    "size-4 shrink-0 rounded-full",
                    i < current && "bg-muted",
                    i === current && "border-2 border-lavender",
                    i > current && "border border-line-strong",
                  )}
                />
                <span
                  className={cn(
                    i < current && "text-muted",
                    i === current && "font-medium text-ink",
                    i > current && "text-faint",
                  )}
                >
                  {step}
                </span>
              </li>
            ))}
          </ol>
          <span className="mt-4 block rounded-md border border-line-strong bg-overlay py-1 text-center font-medium text-ink">
            Track order
          </span>
        </div>
      </div>
    </Canvas>
  );
}

/** Fictional product names for the store picture. */
const storeItems = ["Cotton kurta", "Leather sandals", "Clay mug set", "Wool shawl"] as const;

/**
 * Web Development example: a fictional online store on a computer screen, flat and neutral.
 *
 * Input: none. Output: an aria-hidden store header and a grid of four product tiles.
 */
export function WebStoreVisual() {
  return (
    <div aria-hidden="true" className="bg-surface p-5 text-ink md:p-6">
      <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
        <span className="font-medium text-ink">Sample store</span>
        <span className="flex items-center gap-3 text-small text-muted">
          <span className="max-sm:hidden">New in</span>
          <span className="max-sm:hidden">Collections</span>
          <span className="rounded-tag border border-line-strong bg-raised px-2 py-1 font-mono text-meta text-ink">
            Cart · 2
          </span>
        </span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {storeItems.map((name, i) => (
          <div key={name} className="flex flex-col gap-2">
            {/* Product photos stand in as flat tiles in two neutral steps. */}
            <span
              className={cn(
                "block aspect-[4/3] rounded-md border border-line",
                i % 2 === 0 ? "bg-raised" : "bg-overlay",
              )}
            />
            <span className="text-small font-medium text-ink">{name}</span>
            <span className="h-2 w-12 rounded-full bg-line-strong" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** The header illustration for each service slug; every service has one. */
export const serviceVisuals: Record<ServiceSlug, () => ReactNode> = {
  ai: ScentHuntVisual,
  software: BookFlowVisual,
  web: WebVisual,
  analytics: RetailVisual,
  automation: AutomationVisual,
};
