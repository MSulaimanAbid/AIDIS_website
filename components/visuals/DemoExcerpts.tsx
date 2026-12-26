/**
 * @file Static result "excerpts" of the three prototypes, shown on service pages.
 *
 * What it does: runs each demo's own logic on its sample data and renders the result as a
 * small read-only window (ScentHunt top match, BookFlow intake log, retail table by city),
 * each linking to the full demo.
 *
 * Why it exists: service pages get a real-looking example with no client JavaScript, and the
 * figures always match the live demo because they come from the same code and data.
 */
import type { ReactNode } from "react";
import { TextLink } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import {
  describeLog,
  emptyIntake,
  sampleBookOrders,
  submitOrder,
  type IntakeLog,
} from "@/lib/demos/bookflow";
import { sampleRetailOrders, summarizeByCity } from "@/lib/demos/retail";
import {
  families,
  occasions,
  priceLimits,
  rankBlends,
  sampleBlends,
  topMatch,
  type Preferences,
} from "@/lib/demos/scenthunt";
import { formatNumber, formatPercent, formatPKR } from "@/lib/format";
import { projectHref } from "@/content/projects";
import type { ServiceSlug } from "@/content/services";
import { WindowBar } from "@/components/ui/Window";

/*
 * Each service page's moment: the result state of its prototype, computed at build time from the
 * demo's own fictional sample data (lib/demos/*), so every name and figure is one the live demo
 * shows. Server components, no client JavaScript. Flat surface card, Space Mono for IDs and figures,
 * the marker bar on the row that needs attention, then "Open the full demo".
 */

/**
 * The shared window around each excerpt.
 *
 * Input: `title` (caption), `meta` (short summary line), `project` (project slug) and
 * `children` (the excerpt body).
 * Output: a <figure> window with a title bar, header, body and an "Open the full demo" link.
 *
 * Why: keeps the three excerpts looking the same and always labelled as fictional data.
 */
function Excerpt({
  title,
  meta,
  project,
  children,
}: {
  title: string;
  meta: ReactNode;
  /** Project slug: "Open the full demo" goes to the live demo on its project page. */
  project: string;
  children: ReactNode;
}) {
  return (
    <figure className="window @container on-panel">
      <WindowBar label={`${project}.exe`} />
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line px-5 py-4">
        <figcaption className="text-label font-medium text-ink">{title}</figcaption>
        <p className="font-mono text-meta text-muted">{meta}</p>
      </div>
      {children}
      <div className="flex flex-wrap items-center justify-between gap-x-4 px-5 py-1">
        <p className="py-3 font-mono text-meta text-faint">Prototype · fictional data</p>
        <TextLink href={`${projectHref(project)}#demo`} standalone>
          Open the full demo
        </TextLink>
      </div>
    </figure>
  );
}

/*
 * ScentHunt: the demo's opening choices (woody, office, up to PKR 5,000), taken from its own option
 * lists, so the full demo opens on the same result.
 */
const scentPrefs: Preferences = {
  family: families[1],
  occasion: occasions[1],
  maxPrice: priceLimits[1],
};

/**
 * ScentHunt: the top match with the rules that ranked it first, then the next two blends.
 *
 * Input: none.
 * Output: an Excerpt window, or null if no blend matches (cannot happen with the sample data).
 *
 * Why: shows the AI service's "explained recommendation" result without running the demo.
 */
export function ScentHuntExcerpt() {
  const ranked = rankBlends(sampleBlends, scentPrefs);
  const top = topMatch(ranked);
  if (!top) return null;
  // Second and third place (so each row's rank number is its index + 2).
  const next = ranked.slice(1, 3);

  return (
    <Excerpt
      title="ScentHunt blend finder"
      meta={`${scentPrefs.family} · ${scentPrefs.occasion} · Up to ${formatPKR(scentPrefs.maxPrice)}`}
      project="scenthunt"
    >
      <div className="marker-y border-b border-line px-5 py-5">
        <p className="text-small text-muted">Top match</p>
        <p className="mt-1 flex flex-wrap items-baseline justify-between gap-x-4">
          <span className="font-display text-h3 font-medium text-ink">{top.blend.name}</span>
          <span className="font-mono text-small text-ink">{formatPKR(top.blend.price)}</span>
        </p>
        <p className="mt-1 text-small text-muted">Notes: {top.blend.notes}</p>
        <p className="mt-4 text-small font-medium text-ink">Why it ranked first</p>
        <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-small text-muted marker:text-faint">
          {top.reasons.map((r) => (
            <li key={r}>{r}</li>
          ))}
          <li>Score {top.score} of 5 — the highest of the blends within your price limit.</li>
        </ul>
      </div>
      <ol className="text-faint">
        {next.map((r, i) => (
          <li
            key={r.blend.name}
            className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-baseline gap-x-4 border-b border-line px-5 py-3"
          >
            <span className="font-mono text-small">{i + 2}</span>
            <span className="text-small">
              {r.blend.name}
              {/* The price sits under the name in a narrow card, after it from 384px. */}
              <span className="font-mono @max-sm:block">
                <span className="@max-sm:hidden"> · </span>
                {formatPKR(r.blend.price)}
              </span>
            </span>
            <span className="font-mono text-small">Score {r.score}</span>
          </li>
        ))}
      </ol>
    </Excerpt>
  );
}

/** Short label for each BookFlow log outcome, shown at the right of each row. */
const outcomeLabel: Record<IntakeLog["kind"], string> = {
  accepted: "Queued",
  paused: "Cover missing",
  "duplicate-blocked": "Duplicate blocked",
  resumed: "Cover added",
};

/**
 * describeLog's sentence without the leading order reference (the row already shows it).
 *
 * Input: `entry`, one intake log entry.
 * Output: the sentence with the reference removed and its first letter capitalised.
 *
 * Why: avoids showing the order reference twice in the same row.
 */
function logSentence(entry: IntakeLog) {
  // Drop the reference and the character after it.
  const text = describeLog(entry).slice(entry.ref.length + 1);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * BookFlow: the three sample orders submitted, then the first one again. The repeat is blocked and
 * the order without a cover is paused: those two rows need a person and carry the marker bar.
 *
 * Input: none.
 * Output: an Excerpt window listing each log entry with its outcome.
 *
 * Why: shows the software service's duplicate blocking and pause result without the demo.
 */
export function BookFlowExcerpt() {
  // Feed every sample order, then the first again, through the real intake logic.
  const state = [...sampleBookOrders, sampleBookOrders[0]].reduce(submitOrder, emptyIntake);
  const queued = state.entries.filter((e) => e.state === "queued-for-printing").length;
  const paused = state.entries.length - queued;
  const blocked = state.log.filter((e) => e.kind === "duplicate-blocked").length;

  return (
    <Excerpt
      title="BookFlow order intake"
      meta={`${queued} queued · ${paused} paused · ${blocked} blocked`}
      project="bookflow"
    >
      <ol>
        {state.log.map((entry, i) => {
          const order = sampleBookOrders.find((o) => o.ref === entry.ref);
          const needsPerson = entry.kind === "paused" || entry.kind === "duplicate-blocked";
          return (
            <li
              key={`${entry.ref}-${i}`}
              className={cn(
                // Below a 384px-wide card the outcome sits under the order instead of beside it.
                "grid gap-x-4 gap-y-1 border-b border-line px-5 py-4 @sm:grid-cols-[minmax(0,1fr)_auto]",
                needsPerson ? "marker-y text-ink" : "text-faint",
              )}
            >
              <span className="text-small">
                <span className="font-mono">{entry.ref}</span>
                {order && <> · {order.title}</>}
              </span>
              <span className="text-small @sm:text-right">{outcomeLabel[entry.kind]}</span>
              {needsPerson && (
                <span className="text-small text-muted @sm:col-span-2">{logSentence(entry)}</span>
              )}
            </li>
          );
        })}
      </ol>
    </Excerpt>
  );
}

/**
 * Retail analytics: delivered sales and returns for each city in the 72-order sample. The city
 * with the highest returned value carries the marker bar (one highlighted row).
 *
 * Input: none.
 * Output: an Excerpt window with a city table and a line naming the highest returns.
 *
 * Why: shows the analytics service's result without the demo.
 */
export function RetailExcerpt() {
  const rows = summarizeByCity(sampleRetailOrders);
  // The city with the highest returned value.
  const flagged = rows.reduce((a, b) => (b.returnedValue > a.returnedValue ? b : a));
  // 20px at the card's edges, 12px between columns. The return rate column shows from a 384px-wide card (@sm).
  const cell = "px-3 py-3 text-right font-mono";
  const head = "px-3 py-3 align-bottom font-normal";

  return (
    <Excerpt
      title="Delivered sales vs returns by city"
      meta={`${formatNumber(sampleRetailOrders.length)} orders · amounts in PKR`}
      project="retail-analytics"
    >
      <table className="w-full border-collapse text-small">
        <caption className="sr-only">
          Delivered sales, returned value and return rate for each city, in PKR
        </caption>
        <thead>
          <tr className="border-b border-line text-faint">
            <th scope="col" className={cn(head, "pl-5 text-left")}>
              City
            </th>
            <th scope="col" className={cn(head, "text-right")}>
              Delivered sales
            </th>
            <th scope="col" className={cn(head, "pr-5 text-right @xs:pr-3")}>
              Returned value
            </th>
            <th scope="col" className={cn(head, "hidden pr-5 text-right @sm:table-cell")}>
              Return rate
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const marked = r === flagged;
            return (
              <tr
                key={r.city}
                className={cn("border-b border-line", marked ? "text-ink" : "text-muted")}
              >
                <th
                  scope="row"
                  className={cn("px-3 py-3 pl-5 text-left font-normal", marked && "marker-y")}
                >
                  {r.city}
                </th>
                <td className={cell}>{formatNumber(r.deliveredSales)}</td>
                <td className={cn(cell, "pr-5 @xs:pr-3")}>{formatNumber(r.returnedValue)}</td>
                <td className={cn(cell, "hidden pr-5 @sm:table-cell")}>
                  {formatPercent(r.returnRate)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="border-b border-line px-5 py-3 text-small text-muted">
        Highest returned value: {flagged.city}, {formatPKR(flagged.returnedValue)}
      </p>
    </Excerpt>
  );
}

/**
 * The example for each service that has a static prototype excerpt.
 * Service pages look up their slug here; services without an entry show no excerpt.
 */
export const serviceExcerpts: Partial<Record<ServiceSlug, () => ReactNode>> = {
  ai: ScentHuntExcerpt,
  software: BookFlowExcerpt,
  analytics: RetailExcerpt,
};
