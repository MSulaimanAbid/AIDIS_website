"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { buttonClasses, TextLink } from "@/components/ui/Button";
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
import { DemoFrame } from "./DemoFrame";

/** Fired by "Try the demo" links; the demo reveals both exceptions and takes focus. */
export const OPEN_ORDER_REVIEW_EVENT = "aidis:open-order-review";

type View = "initial" | "exceptions" | "all";

const statusMeta: Record<
  ReviewRow["status"],
  { tone: StatusTone; label: (r: ReviewRow) => string }
> = {
  matched: { tone: "success", label: () => "Matched" },
  short: { tone: "warning", label: (r) => `Short by ${formatPKR(r.difference ?? 0)}` },
  over: { tone: "warning", label: (r) => `Over by ${formatPKR(Math.abs(r.difference ?? 0))}` },
  "missing-payment": { tone: "warning", label: () => "No payment record" },
  duplicate: { tone: "warning", label: () => "Duplicate ID — review" },
};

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

const viewAnnouncement: Record<View, (n: number, total: number) => string> = {
  initial: () => "Example reset. Showing order 1042.",
  exceptions: (n) => `Showing ${n} orders that need review.`,
  all: (n, total) => `Showing all ${total} orders: ${n} need review, listed first.`,
};

export function OrderReview({
  headingLevel = "h2",
  className,
}: {
  headingLevel?: "h2" | "h3";
  className?: string;
}) {
  const { rows, summary } = useMemo(() => reconcile(sampleOrders, samplePayments), []);
  const ordered = useMemo(() => exceptionsFirst(rows), [rows]);
  const [view, setView] = useState<View>("initial");
  const [expanded, setExpanded] = useState<ReadonlySet<number>>(new Set());
  const [announcement, setAnnouncement] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);

  const visible =
    view === "all"
      ? ordered
      : view === "exceptions"
        ? ordered.filter((r) => r.status !== "matched")
        : ordered.filter((r) => r.orderId === 1042);

  const changeView = (next: View) => {
    setView(next);
    if (next === "initial") setExpanded(new Set());
    setAnnouncement(viewAnnouncement[next](summary.exceptionCount, summary.orderCount));
  };

  useEffect(() => {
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
    return () => window.removeEventListener(OPEN_ORDER_REVIEW_EVENT, open);
  }, [summary]);

  const toggle = (id: number) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const viewButton = (target: View, label: string) => (
    <button
      type="button"
      aria-pressed={view === target}
      onClick={() => changeView(target)}
      className={buttonClasses(
        view === target ? "primary" : "secondary",
        "md",
        "min-h-11 px-4 text-sm",
      )}
    >
      {label}
    </button>
  );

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
        <TextLink
          href="/contact?service=automation"
          className="inline-flex min-h-11 items-center self-start"
        >
          Discuss my order workflow
        </TextLink>
      }
    >
      <dl className="grid grid-cols-2 gap-3">
        {[
          ["Expected", formatPKR(summary.expectedTotal)],
          ["Received", formatPKR(summary.receivedTotal)],
          ["Difference on matched IDs", formatPKR(summary.differenceOnMatchedIds)],
          ["Unverified (no payment record)", formatPKR(summary.unverifiedTotal)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg bg-lavender-50 p-3">
            <dt className="text-sm leading-5 text-muted">{label}</dt>
            <dd className="mt-1 text-lg leading-6 font-semibold text-white">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-sm leading-5 text-muted">
        <strong className="font-semibold text-ink">{summary.matchedCount} matched</strong> ·{" "}
        <strong className="font-semibold text-ink">{summary.exceptionCount} need review</strong>
      </p>

      <div
        className="mt-5 flex flex-wrap gap-2"
        role="group"
        aria-label="Choose which orders to show"
      >
        {viewButton("exceptions", "Show unmatched orders")}
        {viewButton("all", `View all ${summary.orderCount}`)}
        <button
          type="button"
          onClick={() => changeView("initial")}
          className={buttonClasses("secondary", "md", "min-h-11 border-transparent px-4 text-sm")}
        >
          Reset example
        </button>
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <ul
        className={cn(
          "mt-5 divide-y divide-line rounded-lg border border-line",
          view === "all" && "max-h-[26rem] overflow-y-auto",
        )}
      >
        {visible.map((r) => {
          const meta = statusMeta[r.status];
          const open = expanded.has(r.orderId);
          const panelId = `order-${r.orderId}-explanation`;
          return (
            <li key={r.orderId} className="p-3">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={panelId}
                  onClick={() => toggle(r.orderId)}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-md font-semibold text-lavender underline decoration-lavender/40 underline-offset-4 hover:decoration-lavender"
                >
                  Order {r.orderId}
                  <Icon
                    name="arrow-right"
                    className={cn("size-4 transition-transform duration-160", open && "rotate-90")}
                  />
                </button>
                <StatusLabel tone={meta.tone}>{meta.label(r)}</StatusLabel>
              </div>
              <p className="text-sm leading-5 text-muted">
                Expected {formatPKR(r.expected)} · Received{" "}
                {r.received === null ? "no record" : formatPKR(r.received)}
              </p>
              <p
                id={panelId}
                hidden={!open}
                className="mt-2 rounded-md bg-lavender-50 p-3 text-sm leading-5"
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
          <p className="mt-3 rounded-md bg-lavender-50 p-3 text-sm leading-5">
            Order {missing.orderId}: {explainRow(missing)}
          </p>
        )}
      </noscript>
    </DemoFrame>
  );
}
