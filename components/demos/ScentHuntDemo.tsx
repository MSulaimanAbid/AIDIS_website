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
import { DemoFrame } from "./DemoFrame";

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
      <legend className="text-label font-semibold text-white">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((opt) => (
          <label
            key={opt}
            className={cn(
              "relative inline-flex min-h-11 cursor-pointer items-center rounded-lg border px-4 text-sm font-semibold transition-colors duration-160",
              "has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-(--focus-ring)",
              value === opt
                ? "border-deep bg-deep text-white"
                : "border-line-strong bg-surface text-ink hover:border-lavender/60",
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

export function ScentHuntDemo() {
  const [family, setFamily] = useState<Family>("Woody");
  const [occasion, setOccasion] = useState<Occasion>("Office");
  const [maxPrice, setMaxPrice] = useState<number>(5000);

  const ranked = useMemo(
    () => rankBlends(sampleBlends, { family, occasion, maxPrice }),
    [family, occasion, maxPrice],
  );
  const top = topMatch(ranked);

  return (
    <DemoFrame
      demo="scenthunt"
      titleId="scenthunt-demo-title"
      title="ScentHunt blend finder"
      description="Choose a scent family, occasion and price limit. Explicit rules rank eight fictional blends and explain the top match."
    >
      <div className="grid gap-5">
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

      <div
        role="status"
        aria-live="polite"
        className="mt-6 rounded-lg border-l-4 border-lavender bg-lavender-50 p-4"
      >
        {top ? (
          <>
            <p className="text-sm leading-5 font-semibold text-lavender">Top match</p>
            <p className="mt-1 text-subtitle font-semibold text-white">
              {top.blend.name} · {formatPKR(top.blend.price)}
            </p>
            <p className="text-sm leading-5 text-muted">Notes: {top.blend.notes}</p>
            <p className="mt-3 text-sm leading-5 font-semibold">Why it ranked first</p>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-5">
              {top.reasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
              <li>Score {top.score} of 5 — the highest of the blends within your price limit.</li>
            </ul>
          </>
        ) : (
          <p className="text-label">
            No blend within {formatPKR(maxPrice)} matches your scent family or occasion. Try raising
            the price limit or choosing another occasion.
          </p>
        )}
      </div>

      <h3 className="mt-6 text-label font-semibold text-white">All eight blends, ranked</h3>
      <ol className="mt-3 grid gap-2">
        {ranked.map((r, i) => (
          <li
            key={r.blend.name}
            className={cn(
              "flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line p-3",
              !r.withinBudget && "bg-lavender-50",
            )}
          >
            <span>
              <span className="mr-2 text-sm text-muted">{i + 1}.</span>
              <span className="font-semibold text-white">{r.blend.name}</span>
              <span className="text-sm text-muted">
                {" "}
                · {r.blend.family} · {formatPKR(r.blend.price)}
              </span>
            </span>
            <span className="flex items-center gap-2">
              {!r.withinBudget && <StatusLabel>Over limit</StatusLabel>}
              <span className="text-sm font-semibold">Score {r.score}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-sm leading-5 text-muted">
        Scoring: scent family +3, occasion +2. Blends above the price limit rank last. Ties go to
        the lower price.
      </p>
    </DemoFrame>
  );
}
