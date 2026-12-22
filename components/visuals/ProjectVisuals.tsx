import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { sampleBookOrders } from "@/lib/demos/bookflow";
import { sampleRetailOrders, summarizeByCity } from "@/lib/demos/retail";
import { rankBlends, sampleBlends } from "@/lib/demos/scenthunt";

/*
 * Card illustrations for the three prototypes. Each is drawn from the prototype's own fictional
 * sample data, so the picture always matches what the demo shows. Decorative: hidden from
 * assistive technology, because the card's text already describes the project.
 */

export function Canvas({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative isolate flex h-full flex-col justify-center gap-2.5 overflow-hidden bg-night hero-light p-5 text-[0.8125rem] leading-5 sm:p-6",
        className,
      )}
    >
      <div className="pointer-events-none absolute inset-0 -z-10 hero-grid" />
      {children}
    </div>
  );
}

export function Chip({ tone, children }: { tone: "ok" | "warn" | "brand"; children: ReactNode }) {
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-2.5 py-0.5 text-xs leading-5 font-semibold",
        tone === "ok" && "bg-lavender/15 text-lavender",
        tone === "warn" && "bg-[#ffd98a]/15 text-[#ffd98a]",
        tone === "brand" && "bg-lavender text-deep",
      )}
    >
      {children}
    </span>
  );
}

/** BookFlow: an order accepted, its repeat blocked, and an order paused for a missing cover. */
export function BookFlowVisual() {
  const [first, missingCover] = [
    sampleBookOrders[0],
    sampleBookOrders.find((o) => !o.hasCover) ?? sampleBookOrders[1],
  ];
  const rows = [
    { order: first, chip: <Chip tone="ok">Queued</Chip> },
    { order: first, chip: <Chip tone="warn">Duplicate blocked</Chip>, muted: true },
    { order: missingCover, chip: <Chip tone="warn">Cover missing</Chip> },
  ];
  return (
    <Canvas>
      {rows.map(({ order, chip, muted }, i) => (
        <div
          key={i}
          className={cn(
            "flex items-center justify-between gap-3 rounded-lg border border-deep-700 bg-deep-800/90 px-3.5 py-2.5",
            muted && "border-dashed",
          )}
        >
          <span className="min-w-0 truncate text-white">
            <span className="font-semibold">{order.ref}</span>
            <span className="text-on-deep-muted"> · {order.title}</span>
          </span>
          {chip}
        </div>
      ))}
    </Canvas>
  );
}

/** ScentHunt: chosen preferences and the top three blends with their rule scores. */
export function ScentHuntVisual() {
  const prefs = { family: "Woody", occasion: "Evening", maxPrice: 8000 } as const;
  const top = rankBlends(sampleBlends, prefs).slice(0, 3);
  const max = 5; // family (+3) + occasion (+2)
  return (
    <Canvas>
      <div className="flex flex-wrap gap-1.5">
        <Chip tone="brand">{prefs.family}</Chip>
        <Chip tone="brand">{prefs.occasion}</Chip>
        <Chip tone="ok">Under PKR 8,000</Chip>
      </div>
      <div className="mt-1 flex flex-col gap-2">
        {top.map((r, i) => (
          <div
            key={r.blend.name}
            className="rounded-lg border border-deep-700 bg-deep-800/90 px-3.5 py-2"
          >
            <span className="flex items-center justify-between gap-3">
              <span className="truncate font-semibold text-white">
                {i + 1}. {r.blend.name}
              </span>
              {i === 0 && <span className="text-xs font-semibold text-lavender">Top match</span>}
            </span>
            <span className="mt-1.5 block h-1.5 rounded-full bg-deep-700">
              <span
                data-grow="x"
                className={cn(
                  "block h-full rounded-full",
                  i === 0 ? "bg-lavender" : "bg-primary-400",
                )}
                style={{ width: `${(r.score / max) * 100}%`, "--i": i } as CSSProperties}
              />
            </span>
          </div>
        ))}
      </div>
    </Canvas>
  );
}

/** Retail analytics: delivered and returned orders for each city in the 72-order sample. */
export function RetailVisual() {
  const rows = summarizeByCity(sampleRetailOrders);
  const max = Math.max(...rows.map((r) => r.deliveredCount));
  return (
    <Canvas className="gap-3">
      <div className="flex items-center gap-4 text-xs font-medium text-on-deep-muted">
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-lavender" /> Delivered
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-primary-400" /> Returned
        </span>
      </div>
      <div className="flex h-[55%] items-end gap-[6%] border-b border-deep-700">
        {rows.map((r, i) => (
          <div key={r.city} className="flex h-full flex-1 items-end justify-center gap-[2px]">
            <span
              data-grow="y"
              className="w-1/2 rounded-t bg-lavender"
              style={{ height: `${(r.deliveredCount / max) * 100}%`, "--i": i } as CSSProperties}
            />
            <span
              data-grow="y"
              className="w-1/2 rounded-t bg-primary-400"
              style={{ height: `${(r.returnedCount / max) * 100}%`, "--i": i } as CSSProperties}
            />
          </div>
        ))}
      </div>
      <div className="flex gap-[6%] text-center text-xs text-on-deep-muted">
        {rows.map(({ city: c }) => (
          <span key={c} className="flex-1 truncate">
            {c}
          </span>
        ))}
      </div>
    </Canvas>
  );
}

export const projectVisuals: Record<string, () => ReactNode> = {
  bookflow: BookFlowVisual,
  scenthunt: ScentHuntVisual,
  "retail-analytics": RetailVisual,
};

/** Placeholder art for projects whose details are not yet published: a document being drafted. */
export function ResearchVisual() {
  return (
    <Canvas className="items-center">
      <div className="flex w-[58%] max-w-[13rem] flex-col gap-2.5 rounded-xl border border-dashed border-deep-700 bg-deep-800/70 p-4">
        <span className="h-2 w-2/3 rounded-full bg-lavender/35" />
        <span className="h-2 w-full rounded-full bg-deep-700" />
        <span className="h-2 w-5/6 rounded-full bg-deep-700" />
        <span className="h-2 w-1/2 rounded-full bg-deep-700" />
      </div>
    </Canvas>
  );
}

/** Renders a picture at a larger size and shrinks it, so small tiles keep the full layout. */
/** Renders a picture at a smaller scale inside a fixed box, so nothing is cropped. */
export function Scaled({ scale, children }: { scale: number; children: ReactNode }) {
  const size = `${100 / scale}%`;
  return (
    <div
      className="absolute top-0 left-0 origin-top-left"
      style={{ width: size, height: size, transform: `scale(${scale})` }}
    >
      {children}
    </div>
  );
}

/** Work page header: the three prototype pictures as one collage. */
export function WorkCollage() {
  const tile = "relative overflow-hidden rounded-xl border border-deep-700 shadow-raised";
  return (
    <div aria-hidden="true" className="grid grid-cols-2 gap-3">
      <div className={cn(tile, "col-span-2 aspect-[16/8]")}>
        <Scaled scale={0.85}>
          <BookFlowVisual />
        </Scaled>
      </div>
      <div className={cn(tile, "aspect-[4/3.4]")}>
        <Scaled scale={0.6}>
          <ScentHuntVisual />
        </Scaled>
      </div>
      <div className={cn(tile, "aspect-[4/3.4]")}>
        <Scaled scale={0.6}>
          <RetailVisual />
        </Scaled>
      </div>
    </div>
  );
}
