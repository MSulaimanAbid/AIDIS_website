/**
 * @file The interactive ScentHunt blend finder demo.
 *
 * What it does: the visitor picks a scent family, occasion and price limit; eight fictional
 * blends are scored by explicit rules, the top match is explained, and the full ranking shown.
 *
 * Why it exists: it shows a transparent, rule-based recommender using fictional data. The
 * scoring lives in lib/demos/scenthunt; this file is only the UI. Runs fully in the browser.
 */
"use client";

import { useMemo, useState } from "react";
import { StatusLabel } from "@/components/ui/StatusLabel";
import { cn } from "@/lib/cn";
import {
  families,
  occasions,
  priceLimits,
  rankBlends,
  sampleBlends,
  topMatch,
  type Family,
  type Occasion,
} from "@/lib/demos/scenthunt";
import { formatPKR } from "@/lib/format";
import { choiceClasses, DemoFrame, rowInset, rowsBleed } from "./DemoFrame";

/**
 * A group of radio choices styled as buttons.
 *
 * Input: `legend` (group label), `name` (radio group name), `options`, the selected `value`,
 * `onChange` (called with the picked option) and optional `format` (option to label text).
 * Output: a <fieldset> of labelled, visually hidden radio inputs.
 *
 * Why: real radios keep keyboard and screen reader behaviour, while the labels look like the
 * demo's choice buttons. The label shows the focus ring when its hidden radio is focused.
 */
function ChoiceGroup<T extends string | number>({
  legend,
  name,
  options,
  value,
  onChange,
  format = String,
}: {
  legend: string;
  name: string;
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  format?: (v: T) => string;
}) {
  return (
    <fieldset>
      <legend className="text-small font-medium text-ink">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((opt) => (
          <label
            key={opt}
            className={cn(
              choiceClasses(value === opt),
              "relative cursor-pointer",
              "has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-(--focus-ring)",
            )}
          >
            <input
              type="radio"
              name={name}
              value={String(opt)}
              checked={value === opt}
              onChange={() => onChange(opt)}
              className="sr-only"
            />
            {format(opt)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * Renders the ScentHunt blend finder demo.
 *
 * Input: none (uses the built-in sample blends).
 * Output: a DemoFrame with three choice groups, the top match with reasons, and the ranking.
 *
 * Why: lets visitors see how a recommendation is reached and why, rather than a black box.
 */
export function ScentHuntDemo() {
  // Starting choices, so a result is shown before the visitor picks anything.
  const [family, setFamily] = useState<Family>("Woody");
  const [occasion, setOccasion] = useState<Occasion>("Office");
  const [maxPrice, setMaxPrice] = useState<number>(5000);

  // Re-rank only when a choice changes.
  const ranked = useMemo(
    () => rankBlends(sampleBlends, { family, occasion, maxPrice }),
    [family, occasion, maxPrice],
  );
  // The best blend within budget, or nothing if none fits.
  const top = topMatch(ranked);

  return (
    <DemoFrame
      demo="scenthunt"
      titleId="scenthunt-demo-title"
      title="ScentHunt blend finder"
      description="Choose a scent family, occasion and price limit. Explicit rules rank eight fictional blends and explain the top match."
    >
      <div className="grid gap-6">
        <ChoiceGroup
          legend="Scent family"
          name="family"
          options={families}
          value={family}
          onChange={setFamily}
        />
        <ChoiceGroup
          legend="Occasion"
          name="occasion"
          options={occasions}
          value={occasion}
          onChange={setOccasion}
        />
        <ChoiceGroup
          legend="Price limit"
          name="price"
          options={priceLimits}
          value={maxPrice as (typeof priceLimits)[number]}
          onChange={setMaxPrice}
          format={(v) => `Up to ${formatPKR(v)}`}
        />
      </div>

      {/* The result is the one item that needs attention: it carries the marker bar. */}
      <div
        role="status"
        aria-live="polite"
        className={cn(rowsBleed, rowInset, "marker-y mt-8 border-y border-line py-5")}
      >
        {top ? (
          <>
            <p className="font-mono text-meta text-muted">Top match</p>
            <p className="mt-2 text-h3 text-ink">
              {top.blend.name} · <span className="font-mono">{formatPKR(top.blend.price)}</span>
            </p>
            <p className="mt-1 text-small text-muted">Notes: {top.blend.notes}</p>
            <p className="mt-4 text-small font-medium text-ink">Why it ranked first</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-small text-muted marker:text-faint">
              {top.reasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
              <li>Score {top.score} of 5 — the highest of the blends within your price limit.</li>
            </ul>
          </>
        ) : (
          <p className="text-label text-ink">
            No blend within {formatPKR(maxPrice)} matches your scent family or occasion. Try raising
            the price limit or choosing another occasion.
          </p>
        )}
      </div>

      <h3 className="mt-8 text-label font-medium text-ink">All eight blends, ranked</h3>
      <ol className={cn(rowsBleed, "mt-3 border-t border-line")}>
        {ranked.map((r, i) => (
          <li
            key={r.blend.name}
            className={cn(
              rowInset,
              "grid grid-cols-[2rem_minmax(0,1fr)] items-baseline gap-x-2 gap-y-1 border-b border-line py-3 sm:grid-cols-[2rem_minmax(0,1fr)_auto]",
            )}
          >
            <span aria-hidden="true" className="font-mono text-meta text-faint">
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className="min-w-0">
              <span className={cn("font-medium", r.withinBudget ? "text-ink" : "text-muted")}>
                {r.blend.name}
              </span>
              <span className="text-small text-muted">
                {" "}
                · {r.blend.family} · <span className="font-mono">{formatPKR(r.blend.price)}</span>
              </span>
            </span>
            <span className="col-start-2 flex flex-wrap items-center gap-x-3 gap-y-1 sm:col-start-3 sm:justify-end">
              {!r.withinBudget && <StatusLabel>Over limit</StatusLabel>}
              <span className="font-mono text-meta whitespace-nowrap text-muted">
                Score {r.score}
              </span>
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-small text-muted">
        Scoring: scent family +3, occasion +2. Blends above the price limit rank last. Ties go to
        the lower price.
      </p>
    </DemoFrame>
  );
}
