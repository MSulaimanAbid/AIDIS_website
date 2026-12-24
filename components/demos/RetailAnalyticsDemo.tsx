"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";
import {
  channels,
  cities,
  filterOrders,
  sampleRetailOrders,
  summarize,
  summarizeByCity,
  toCsv,
  type RetailFilter,
} from "@/lib/demos/retail";
import { formatNumber, formatPercent, formatPKR } from "@/lib/format";
import { DemoFrame, rowInset, rowsBleed, selectClasses } from "./DemoFrame";

/*
 * Chart colours (dataviz emphasis form): the two series are neutral steps of the text colour,
 * delivered sales stronger than returns, and one lavender highlight marks the city with the
 * highest delivered sales in the current selection. Identity is never colour alone: legend, row
 * labels, values at the bar tips and the full table below.
 */
/** Table cells: the first and last line up with the frame's content edge. */
const cell = "px-2 py-2 first:pl-5 last:pr-5 sm:px-3 md:first:pl-6 md:last:pr-6";

const SERIES = {
  delivered: { label: "Delivered sales", bar: "bg-ink/50" },
  returned: { label: "Returned value", bar: "bg-ink/25" },
} as const;

export function RetailAnalyticsDemo() {
  const [filter, setFilter] = useState<RetailFilter>({ city: "all", channel: "all" });
  const selection = useMemo(() => filterOrders(sampleRetailOrders, filter), [filter]);
  const summary = summarize(selection);
  const byCity = summarizeByCity(selection);
  const max = Math.max(1, ...byCity.map((r) => Math.max(r.deliveredSales, r.returnedValue)));
  const leading = byCity.reduce<(typeof byCity)[number] | undefined>(
    (best, r) =>
      r.deliveredSales > 0 && (!best || r.deliveredSales > best.deliveredSales) ? r : best,
    undefined,
  );

  const download = () => {
    const blob = new Blob([toCsv(selection)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `aidis-sample-orders-${filter.city}-${filter.channel}.csv`.toLowerCase();
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DemoFrame
      demo="retail-analytics"
      titleId="retail-demo-title"
      title="Retail analytics"
      description="Filter 72 fictional orders by city and channel. Compare delivered sales with returns, then download the selected orders as a CSV file."
    >
      {/* Filters: one row above the figures. */}
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
        <div>
          <label htmlFor="retail-city" className="text-small font-medium text-ink">
            City
          </label>
          <div className="relative mt-2">
            <select
              id="retail-city"
              className={selectClasses}
              value={filter.city}
              onChange={(e) =>
                setFilter((f) => ({ ...f, city: e.target.value as RetailFilter["city"] }))
              }
            >
              <option value="all">All cities</option>
              {cities.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <SelectChevron />
          </div>
        </div>
        <div>
          <label htmlFor="retail-channel" className="text-small font-medium text-ink">
            Channel
          </label>
          <div className="relative mt-2">
            <select
              id="retail-channel"
              className={selectClasses}
              value={filter.channel}
              onChange={(e) =>
                setFilter((f) => ({ ...f, channel: e.target.value as RetailFilter["channel"] }))
              }
            >
              <option value="all">All channels</option>
              {channels.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <SelectChevron />
          </div>
        </div>
        <Button variant="secondary" onClick={download}>
          <span>
            Download CSV (<span className="font-mono">{formatNumber(summary.orderCount)}</span>)
          </span>
        </Button>
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {`${summary.orderCount} orders selected. Delivered sales ${formatPKR(summary.deliveredSales)}; returns ${formatPKR(summary.returnedValue)}.`}
      </p>

      {/* Figures on hairlines, DM Mono values. */}
      <dl className="mt-8 grid grid-cols-2 gap-x-4 sm:gap-x-6 lg:grid-cols-4">
        {[
          ["Orders selected", formatNumber(summary.orderCount)],
          ["Delivered sales", formatPKR(summary.deliveredSales)],
          ["Returned value", formatPKR(summary.returnedValue)],
          ["Return rate", formatPercent(summary.returnRate)],
        ].map(([label, value]) => (
          <div key={label} className="flex flex-col gap-1 border-t border-line pt-3 pb-4">
            <dt className="text-small text-muted">{label}</dt>
            <dd className="font-mono text-label whitespace-nowrap text-ink sm:text-h3">{value}</dd>
          </div>
        ))}
      </dl>

      {/* Grouped horizontal bars by city */}
      <figure className="mt-6 border-t border-line pt-6">
        <figcaption className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <span className="text-small font-medium text-ink">
            Delivered sales vs returns by city
          </span>
          <span
            className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-meta text-muted"
            aria-hidden="true"
          >
            {Object.values(SERIES).map((s) => (
              <span key={s.label} className="inline-flex items-center gap-2">
                <span className={cn("size-2 rounded-xs", s.bar)} />
                {s.label}
              </span>
            ))}
            <span className="inline-flex items-center gap-2">
              <span className="size-2 rounded-xs bg-lavender" />
              Highest delivered sales
            </span>
          </span>
        </figcaption>
        <ul className="mt-6 grid gap-4">
          {byCity.map((row) => {
            const lead = row === leading;
            return (
              <li
                key={row.city}
                className="grid gap-1 sm:grid-cols-[7rem_minmax(0,1fr)] sm:items-center sm:gap-4"
              >
                <span className={cn("text-small", lead ? "text-ink" : "text-muted")}>
                  {row.city}
                </span>
                <span className="grid gap-0.5">
                  {(["delivered", "returned"] as const).map((key) => {
                    const value = key === "delivered" ? row.deliveredSales : row.returnedValue;
                    const count = key === "delivered" ? row.deliveredCount : row.returnedCount;
                    return (
                      <span
                        key={key}
                        className="grid grid-cols-[minmax(0,1fr)_6.5rem] items-center gap-2"
                        title={`${row.city} · ${SERIES[key].label}: ${formatPKR(value)} (${count} orders)`}
                      >
                        <span className="sr-only">{`${SERIES[key].label}: `}</span>
                        {/* Track holds the bar so widths stay proportional to the shared max. */}
                        <span aria-hidden="true" className="block h-3">
                          <span
                            className={cn(
                              "block h-full rounded-r-tag",
                              key === "delivered" && lead ? "bg-lavender" : SERIES[key].bar,
                            )}
                            style={{
                              width: `${(value / max) * 100}%`,
                              minWidth: value ? 2 : 0,
                            }}
                          />
                        </span>
                        <span className="font-mono text-meta whitespace-nowrap text-muted">
                          {formatPKR(value)}
                        </span>
                      </span>
                    );
                  })}
                </span>
              </li>
            );
          })}
        </ul>
      </figure>

      {/* Table view: every order behind the figures. */}
      <details className={cn(rowsBleed, "group mt-8 border-t border-line")}>
        <summary
          className={cn(
            rowInset,
            "flex min-h-11 cursor-pointer list-none items-center gap-2 font-medium text-lavender transition-colors duration-150 hover:text-ink [&::-webkit-details-marker]:hidden",
          )}
        >
          <Icon
            name="arrow-right"
            className="size-4 transition-transform duration-150 group-open:rotate-90"
          />
          <span className="underline decoration-lavender/40 underline-offset-4">
            Show the {formatNumber(summary.orderCount)} selected orders
          </span>
        </summary>
        <div className="max-h-80 overflow-auto border-t border-line">
          <table className="w-full text-left text-small">
            <caption className="sr-only">Selected fictional orders</caption>
            <thead className="sticky top-0 bg-surface">
              <tr className="border-b border-line">
                {["Order", "City", "Channel", "Amount", "Status"].map((h) => (
                  <th key={h} scope="col" className={cn(cell, "font-medium text-muted")}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-muted">
              {selection.map((o) => (
                <tr key={o.id}>
                  <td className={cn(cell, "font-mono whitespace-nowrap text-ink")}>{o.id}</td>
                  <td className={cell}>{o.city}</td>
                  <td className={cell}>{o.channel}</td>
                  <td className={cn(cell, "font-mono whitespace-nowrap text-ink")}>
                    {formatPKR(o.amount)}
                  </td>
                  <td className={cell}>{o.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </DemoFrame>
  );
}

/** Decorative chevron for the native selects (their own arrow is hidden by appearance-none). */
function SelectChevron() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-muted"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}
