/**
 * @file The interactive order payment review (cash-on-delivery reconciliation) demo.
 *
 * What it does: compares sample delivered orders with sample courier payment records by order
 * ID, shows totals, and lets the visitor switch between one example order, only the orders that
 * need review, or all orders. Each row expands to a plain-English explanation.
 *
 * Why it exists: it shows the kind of automation AIDIS builds using fictional data. The matching
 * rules live in lib/demos/order-review; this file is only the UI. Runs fully in the browser.
 */
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { TextLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { StatusLabel, type StatusTone } from "@/components/ui/StatusLabel";
import { cn } from "@/lib/cn";
import {
  exceptionsFirst,
  reconcile,
  sampleOrders,
  samplePayments,
  type ReviewRow,
} from "@/lib/demos/order-review";
import { formatPKR } from "@/lib/format";
import { choiceClasses, DemoFrame, rowInset, rowsBleed } from "./DemoFrame";

/** Fired by "Try the demo" links; the demo reveals both exceptions and takes focus. */
export const OPEN_ORDER_REVIEW_EVENT = "aidis:open-order-review";

/** Which rows are shown: one example order, only orders needing review, or every order. */
type View = "initial" | "exceptions" | "all";

/** For each match status: the badge colour and the badge text (some include the amount). */
const statusMeta: Record<
  ReviewRow["status"],
  { tone: StatusTone; label: (r: ReviewRow) => string }
> = {
  matched: { tone: "neutral", label: () => "Matched" },
  short: { tone: "warning", label: (r) => `Short by ${formatPKR(r.difference ?? 0)}` },
  over: { tone: "warning", label: (r) => `Over by ${formatPKR(Math.abs(r.difference ?? 0))}` },
  "missing-payment": { tone: "warning", label: () => "No payment record" },
  duplicate: { tone: "warning", label: () => "Duplicate ID — review" },
};

/**
 * Explains one reviewed order in plain English.
 *
 * Input: `r`, a reconciled row (status, expected and received amounts).
 * Output: a sentence describing what matched or what needs checking.
 *
 * Why: the badge alone is terse; this text tells the visitor what the result means and, for a
 * missing payment, that it is unverified rather than a confirmed loss.
 */
export function explainRow(r: ReviewRow): string {
  switch (r.status) {
    case "matched":
      return `Order ID and amount (${formatPKR(r.expected)}) agree in both records.`;
    case "short":
    case "over":
      return `Expected ${formatPKR(r.expected)}, but the courier record for the same order ID shows ${formatPKR(r.received ?? 0)}. Check the courier statement before following up.`;
    case "missing-payment":
      return `No courier payment record has this order ID. The ${formatPKR(r.expected)} is unverified, not a confirmed loss: the payment may be late, recorded under another ID or missing.`;
    case "duplicate":
      return "This order ID appears more than once, so amounts are not compared. A person needs to review it.";
  }
}

/**
 * Screen reader message for each view; `n` is the number needing review, `total` all orders.
 * Spoken through the live region so a view change is not silent.
 */
const viewAnnouncement: Record<View, (n: number, total: number) => string> = {
  initial: () => "Example reset. Showing order 1042.",
  exceptions: (n) => `Showing ${n} orders that need review.`,
  all: (n, total) => `Showing all ${total} orders: ${n} need review, listed first.`,
};

/**
 * Renders the order payment review demo.
 *
 * Input: `headingLevel` (h2 by default, h3 when nested under another heading) and `className`.
 * Output: a DemoFrame with the totals, view buttons, a live announcement and the order rows.
 *
 * Why: lets visitors see how mismatched or missing courier payments are flagged. It also
 * listens for OPEN_ORDER_REVIEW_EVENT so "Try the demo" links can open it from elsewhere.
 */
export function OrderReview({
  headingLevel = "h2",
  className,
}: {
  headingLevel?: "h2" | "h3";
  className?: string;
}) {
  // Sample data never changes, so reconcile and sort it once.
  const { rows, summary } = useMemo(() => reconcile(sampleOrders, samplePayments), []);
  const ordered = useMemo(() => exceptionsFirst(rows), [rows]);
  const [view, setView] = useState<View>("initial");
  // Order IDs whose explanation is open.
  const [expanded, setExpanded] = useState<ReadonlySet<number>>(new Set());
  // Text for the screen reader live region.
  const [announcement, setAnnouncement] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Rows for the current view; the initial view shows only the example order 1042.
  const visible =
    view === "all"
      ? ordered
      : view === "exceptions"
        ? ordered.filter((r) => r.status !== "matched")
        : ordered.filter((r) => r.orderId === 1042);

  /**
   * Switches the view. Input: the `next` view. Output: none.
   * Why: also collapses rows on reset and announces the change to screen readers.
   */
  const changeView = (next: View) => {
    setView(next);
    if (next === "initial") setExpanded(new Set());
    setAnnouncement(viewAnnouncement[next](summary.exceptionCount, summary.orderCount));
  };

  // Listen for "Try the demo" clicks anywhere on the page.
  useEffect(() => {
    // Handles OPEN_ORDER_REVIEW_EVENT. Input: none. Output: none.
    // Why: shows the orders needing review, scrolls to the demo and focuses its heading.
    const open = () => {
      setView("exceptions");
      setAnnouncement(viewAnnouncement.exceptions(summary.exceptionCount, summary.orderCount));
      // The demo now sits below the first screen: glide to it, then move focus without a jump.
      const heading = headingRef.current;
      const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      (heading?.closest("section") ?? heading)?.scrollIntoView({
        behavior: smooth ? "smooth" : "auto",
        block: "start",
      });
      heading?.focus({ preventScroll: true });
    };
    window.addEventListener(OPEN_ORDER_REVIEW_EVENT, open);
    // Remove the listener on unmount so it never fires on a stale component.
    return () => window.removeEventListener(OPEN_ORDER_REVIEW_EVENT, open);
  }, [summary]);

  /**
   * Opens or closes one row's explanation. Input: the order `id`. Output: none.
   * Why: each row can be expanded on its own.
   */
  const toggle = (id: number) =>
    setExpanded((prev) => {
      // Copy the set so React sees a new value and re-renders.
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  /**
   * Builds one toggle button for a view. Input: the `target` view and its `label`.
   * Output: a button with aria-pressed showing whether that view is active.
   */
  const viewButton = (target: View, label: string) => (
    <button
      type="button"
      aria-pressed={view === target}
      onClick={() => changeView(target)}
      className={choiceClasses(view === target)}
    >
      {label}
    </button>
  );

  // The order with no payment record, described in the <noscript> fallback below.
  const missing = rows.find((r) => r.status === "missing-payment");

  return (
    <DemoFrame
      demo="cod-reconciliation"
      titleId="order-review-title"
      title="Order payment review"
      headingLevel={headingLevel}
      headingRef={headingRef}
      className={cn("scroll-mt-28", className)}
      description={`${summary.orderCount} delivered cash-on-delivery orders compared with courier payment records by order ID.`}
      footer={
        // A full 44px touch target, though it reads as a text link.
        <TextLink href="/contact?service=automation" standalone>
          Discuss my order workflow
        </TextLink>
      }
    >
      <dl className="grid grid-cols-2 gap-x-4 sm:gap-x-6">
        {[
          ["Expected", formatPKR(summary.expectedTotal)],
          ["Received", formatPKR(summary.receivedTotal)],
          ["Difference on matched IDs", formatPKR(summary.differenceOnMatchedIds)],
          ["Unverified (no payment record)", formatPKR(summary.unverifiedTotal)],
        ].map(([label, value]) => (
          <div key={label} className="flex flex-col gap-1 border-t border-line pt-3 pb-4">
            <dt className="text-small text-muted">{label}</dt>
            <dd className="font-mono text-label whitespace-nowrap text-ink sm:text-h3">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="border-t border-line pt-3 font-mono text-meta text-muted">
        <strong className="font-normal text-ink">{summary.matchedCount} matched</strong> ·{" "}
        <strong className="font-normal text-ink">{summary.exceptionCount} need review</strong>
      </p>

      <div
        className="mt-6 flex flex-wrap gap-2"
        role="group"
        aria-label="Choose which orders to show"
      >
        {viewButton("exceptions", "Show unmatched orders")}
        {viewButton("all", `View all ${summary.orderCount}`)}
        <button
          type="button"
          onClick={() => changeView("initial")}
          className="inline-flex min-h-11 items-center rounded-control px-4 text-small font-medium whitespace-nowrap text-muted transition-colors duration-150 hover:bg-raised hover:text-ink"
        >
          Reset example
        </button>
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      {/* Rows on hairlines, running to the frame's edges; orders that need a person carry the
          marker bar. */}
      <ul
        className={cn(
          rowsBleed,
          "mt-6 border-t border-line",
          // The full list scrolls inside the frame instead of making the page very long.
          view === "all" && "max-h-[26rem] overflow-y-auto border-b",
        )}
      >
        {visible.map((r) => {
          const meta = statusMeta[r.status];
          const open = expanded.has(r.orderId);
          const panelId = `order-${r.orderId}-explanation`;
          return (
            <li
              key={r.orderId}
              className={cn(
                rowInset,
                "border-b border-line py-2 last:border-b-0",
                r.status !== "matched" && "marker-y",
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={panelId}
                  onClick={() => toggle(r.orderId)}
                  className="-ml-2 inline-flex min-h-11 items-center gap-2 rounded-md px-2 font-mono text-small text-ink underline decoration-ink/30 underline-offset-4 transition-colors duration-150 hover:text-lavender hover:decoration-lavender"
                >
                  Order {r.orderId}
                  <Icon
                    name="arrow-right"
                    className={cn(
                      "size-4 text-muted transition-transform duration-150",
                      open && "rotate-90",
                    )}
                  />
                </button>
                <StatusLabel tone={meta.tone}>{meta.label(r)}</StatusLabel>
              </div>
              <p className="pb-2 font-mono text-meta text-muted">
                Expected {formatPKR(r.expected)} · Received{" "}
                {r.received === null ? "no record" : formatPKR(r.received)}
              </p>
              <p
                id={panelId}
                hidden={!open}
                className="mb-2 rounded-md bg-raised px-4 py-3 text-small text-ink"
              >
                {explainRow(r)}
              </p>
            </li>
          );
        })}
      </ul>

      {/* Without JavaScript the initial view only shows 1042; describe the other exception too. */}
      <noscript>
        {missing && (
          <p className="mt-4 rounded-md bg-raised px-4 py-3 text-small text-ink">
            Order {missing.orderId}: {explainRow(missing)}
          </p>
        )}
      </noscript>
    </DemoFrame>
  );
}
