"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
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
import { DemoFrame } from "./DemoFrame";

/*
 * Chart colours validated with the dataviz palette checker (light surface #FFFFFF): brand purple
 * for delivered sales, teal for returns — both ≥3:1 against white, colour-blind separation ΔE ≥ 22.
 * Identity is never colour-alone: legend + row labels + values at bar tips + full table.
 */
const SERIES = {
  delivered: { label: "Delivered sales", color: "#6B35A8" },
  returned: { label: "Returned value", color: "#2A9D8F" },
} as const;

const selectClasses =
  "block min-h-11 w-full appearance-none rounded-lg border border-line-strong bg-surface px-4 text-label text-ink hover:border-lavender/60";

export function RetailAnalyticsDemo() {
  const [filter, setFilter] = useState<RetailFilter>({ city: "all", channel: "all" });
  const selection = useMemo(() => filterOrders(sampleRetailOrders, filter), [filter]);
  const summary = summarize(selection);
  const byCity = summarizeByCity(selection);
  const max = Math.max(1, ...byCity.map((r) => Math.max(r.deliveredSales, r.returnedValue)));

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
      <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <div>
          <label htmlFor="retail-city" className="text-label font-semibold text-white">
            City
          </label>
          <select
            id="retail-city"
            className={cn(selectClasses, "mt-2")}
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
        </div>
        <div>
          <label htmlFor="retail-channel" className="text-label font-semibold text-white">
            Channel
          </label>
          <select
            id="retail-channel"
            className={cn(selectClasses, "mt-2")}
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
        </div>
        <Button variant="primary" onClick={download}>
          Download CSV ({formatNumber(summary.orderCount)})
        </Button>
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {`${summary.orderCount} orders selected. Delivered sales ${formatPKR(summary.deliveredSales)}; returns ${formatPKR(summary.returnedValue)}.`}
      </p>

      {/* Stat tiles */}
      <dl className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ["Orders selected", formatNumber(summary.orderCount)],
          ["Delivered sales", formatPKR(summary.deliveredSales)],
          ["Returned value", formatPKR(summary.returnedValue)],
          ["Return rate", formatPercent(summary.returnRate)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg bg-lavender-50 p-3">
            <dt className="text-sm leading-5 text-muted">{label}</dt>
            <dd className="mt-1 text-lg leading-6 font-semibold text-white">{value}</dd>
          </div>
        ))}
      </dl>

      {/* Grouped horizontal bars by city */}
      <figure className="mt-6">
        <figcaption className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-label font-semibold text-white">
            Delivered sales vs returns by city
          </span>
          <span className="flex gap-4 text-sm leading-5 text-muted" aria-hidden="true">
            {Object.values(SERIES).map((s) => (
              <span key={s.label} className="inline-flex items-center gap-1.5">
                <span className="size-3 rounded-sm" style={{ background: s.color }} />
                {s.label}
              </span>
            ))}
          </span>
        </figcaption>
        <ul className="mt-4 grid gap-4">
          {byCity.map((row) => (
            <li key={row.city} className="grid gap-1 sm:grid-cols-[7rem_1fr] sm:items-center">
              <span className="text-sm leading-5 font-semibold">{row.city}</span>
              <span className="grid gap-0.5">
                {(["delivered", "returned"] as const).map((key) => {
                  const value = key === "delivered" ? row.deliveredSales : row.returnedValue;
                  const count = key === "delivered" ? row.deliveredCount : row.returnedCount;
                  return (
                    <span
                      key={key}
                      className="grid grid-cols-[1fr_6.5rem] items-center gap-2"
                      title={`${row.city} · ${SERIES[key].label}: ${formatPKR(value)} (${count} orders)`}
                    >
                      <span className="sr-only">{`${SERIES[key].label}: `}</span>
                      {/* Track holds the bar so widths stay proportional to the shared max. */}
                      <span aria-hidden="true" className="block h-4">
                        <span
                          className="block h-full rounded-r-[4px] transition-[width] duration-300"
                          style={{
                            width: `${(value / max) * 100}%`,
                            minWidth: value ? 2 : 0,
                            background: SERIES[key].color,
                          }}
                        />
                      </span>
                      <span className="text-sm leading-5 whitespace-nowrap text-ink tabular-nums">
                        {formatPKR(value)}
                      </span>
                    </span>
                  );
                })}
              </span>
            </li>
          ))}
        </ul>
      </figure>

      {/* Table view: every order behind the figures. */}
      <details className="mt-6 rounded-lg border border-line">
        <summary className="flex min-h-11 cursor-pointer items-center px-4 font-semibold text-lavender">
          Show the {formatNumber(summary.orderCount)} selected orders
        </summary>
        <div className="max-h-80 overflow-auto border-t border-line">
          <table className="w-full text-left text-sm leading-5">
            <caption className="sr-only">Selected fictional orders</caption>
            <thead className="sticky top-0 bg-lavender-50">
              <tr>
                {["Order", "City", "Channel", "Amount", "Status"].map((h) => (
                  <th key={h} scope="col" className="px-4 py-2 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {selection.map((o) => (
                <tr key={o.id}>
                  <td className="px-4 py-2 tabular-nums">{o.id}</td>
                  <td className="px-4 py-2">{o.city}</td>
                  <td className="px-4 py-2">{o.channel}</td>
                  <td className="px-4 py-2 tabular-nums">{formatPKR(o.amount)}</td>
                  <td className="px-4 py-2">{o.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </DemoFrame>
  );
}
