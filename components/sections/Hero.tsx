import { Stage } from "@/components/layout/Stage";
import { ButtonLink, TextLink } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import {
  exceptionsFirst,
  reconcile,
  sampleOrders,
  samplePayments,
  type ReviewRow,
} from "@/lib/demos/order-review";
import { formatPKR } from "@/lib/format";
import { primaryAction, site } from "@/lib/site";

/** The reason a row needs a person, in the demo's own words (components/demos/OrderReview). */
function reason(r: ReviewRow) {
  switch (r.status) {
    case "matched":
      return "Matched";
    case "short":
      return `Short by ${formatPKR(r.difference ?? 0)}`;
    case "over":
      return `Over by ${formatPKR(Math.abs(r.difference ?? 0))}`;
    case "missing-payment":
      return "No payment record";
    case "duplicate":
      return "Duplicate ID — review";
  }
}

/**
 * The homepage's moment: an excerpt of the order payment review prototype, computed at build time
 * from the demo's own fictional sample data (lib/demos/order-review), so every figure is the one
 * the live demo shows. The two orders that need a person carry the marker bar; matched orders sit
 * back in meta grey. Phones show three rows.
 */
function OrderReviewExcerpt() {
  const { rows, summary } = reconcile(sampleOrders, samplePayments);
  const ordered = exceptionsFirst(rows);
  const flagged = ordered.filter((r) => r.status !== "matched");
  const matched = ordered.filter((r) => r.status === "matched").slice(-2);
  const shown = [...flagged, ...matched];

  return (
    <figure className="@container rounded-card border border-line bg-surface">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line px-5 py-4">
        <figcaption className="text-label font-medium text-ink">Order payment review</figcaption>
        <p className="font-mono text-meta text-muted">
          {summary.matchedCount} matched · {summary.exceptionCount} to review
        </p>
      </div>
      <ul>
        {shown.map((r, i) => {
          const needsReview = r.status !== "matched";
          return (
            <li
              key={r.orderId}
              className={cn(
                "grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 border-b border-line px-5 py-4 @sm:grid-cols-[6.5rem_minmax(0,1fr)_auto] @sm:items-baseline",
                needsReview ? "marker-y text-ink" : "text-faint",
                // Phones: the two flagged orders and one matched order.
                i === shown.length - 1 && "max-sm:hidden",
              )}
            >
              <span className="font-mono text-small">Order {r.orderId}</span>
              <span className="text-right font-mono text-small @sm:order-last">
                {formatPKR(r.expected)}
              </span>
              <span
                className={cn("col-span-2 text-small @sm:col-span-1", needsReview && "text-ink")}
              >
                {reason(r)}
              </span>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-x-4 px-5 py-1">
        <p className="py-3 font-mono text-meta text-faint">Prototype · fictional data</p>
        <TextLink href="/services/automation#example" standalone className="text-small">
          Open the demo
        </TextLink>
      </div>
    </figure>
  );
}

/**
 * Homepage first screen: the headline and one specific sentence on the left, the order review
 * excerpt on the right (from 1024px; stacked below that, text first). One
 * primary action (magnetic on a fine pointer) and one quiet link. The excerpt moves with a light
 * parallax (ParallaxLayers).
 */
export function Hero() {
  return (
    <Stage labelledBy="hero-title">
      {/* From 1024px the excerpt keeps a 392px column, so its rows stay on one line and the 64px
          headline still fits in two lines beside it; 7/5 from 1280px. */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-[minmax(0,1fr)_24.5rem] lg:items-center lg:gap-12 xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] xl:gap-16">
        <div className="stage-stagger flex min-w-0 flex-col items-start gap-6">
          {/* The official tagline, once per page in the first screen (the footer repeats it). */}
          <p className="-mb-2 font-mono text-small text-muted">{site.tagline}</p>
          <h1 id="hero-title" className="text-display text-ink">
            {/* "Your Business." on its own line from 768px. */}
            {site.headline.split(". ").map((part, i, all) => (
              <span key={part} className="md:block">
                {i < all.length - 1 ? `${part}. ` : part}
              </span>
            ))}
          </h1>
          <p className="max-w-[36rem] text-lead text-muted xl:text-lead-lg">
            AIDIS builds AI assistants, internal tools, websites, dashboards and automations for
            startups, online retailers and growing businesses in Pakistan.
          </p>
          <div className="flex w-full flex-col items-start gap-3 pt-2 sm:w-auto sm:flex-row sm:items-center sm:gap-6">
            <ButtonLink href={primaryAction.href} variant="primary" size="lg" data-magnetic>
              {primaryAction.label}
            </ButtonLink>
            <TextLink href="#work" standalone>
              See our work
            </TextLink>
          </div>
        </div>
        <div className="min-w-0 animate-rise [animation-delay:180ms]">
          <div data-parallax="media" data-parallax-depth="12">
            <OrderReviewExcerpt />
          </div>
        </div>
      </div>
    </Stage>
  );
}
