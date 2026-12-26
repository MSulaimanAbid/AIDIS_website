/**
 * @file Illustrations for the three prototypes (BookFlow, ScentHunt, retail analytics), plus
 * small helpers used to build and scale them.
 *
 * What it does: each picture is drawn from the prototype's own fictional sample data, so the
 * picture always matches what the demo shows. Flat: rows on hairlines, neutral steps of the
 * text colour, one lavender highlight (the marker bar or the leading bar), Space Mono figures.
 *
 * Why it exists: project cards need a picture of each prototype without screenshots that go
 * stale. Decorative: hidden from assistive technology, because the text beside it describes
 * the project.
 */
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { sampleBookOrders } from "@/lib/demos/bookflow";
import { sampleRetailOrders, summarizeByCity } from "@/lib/demos/retail";
import { rankBlends, sampleBlends } from "@/lib/demos/scenthunt";

/**
 * The illustration's own box: it takes the fill of the frame around it.
 *
 * Input: `children` (the drawing) and optional `className`.
 * Output: an aria-hidden container query box.
 *
 * Why: every illustration shares the same padding, hiding and container queries.
 */
export function Canvas({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "@container relative flex h-full flex-col justify-center gap-3 overflow-hidden p-5 text-small text-ink sm:p-6",
        className,
      )}
    >
      {children}
    </div>
  );
}

/**
 * A quiet tag inside an illustration: neutral for settled states, warning for open ones.
 *
 * Input: `tone` ("ok" neutral, "warn" warning, "brand" stronger fill) and `children` (text).
 * Output: a small bordered <span>.
 */
export function Chip({ tone, children }: { tone: "ok" | "warn" | "brand"; children: ReactNode }) {
  return (
    <span
      className={cn(
        "shrink-0 rounded-tag border px-2 py-0.5 font-mono text-meta",
        tone === "ok" && "border-line text-muted",
        tone === "warn" && "border-warning-fg/20 bg-warning-bg text-warning-fg",
        tone === "brand" && "border-line-strong bg-overlay text-ink",
      )}
    >
      {children}
    </span>
  );
}

/**
 * A row on a hairline.
 *
 * Input: `marked` (adds the marker bar for the one row that needs attention), `muted` (fainter
 * text), `index` (position, for the hover stagger) and `children`.
 * Output: a flex row <div> with a bottom border.
 */
function Row({
  marked = false,
  muted = false,
  index = 0,
  children,
}: {
  marked?: boolean;
  muted?: boolean;
  /** Position in the list, for the featured-card hover stagger (globals.css). */
  index?: number;
  children: ReactNode;
}) {
  return (
    <div
      // `data-card-row` and `--i` let globals.css animate rows one after another on hover.
      data-card-row
      style={{ "--i": index } as CSSProperties}
      className={cn(
        "flex items-center justify-between gap-3 border-b border-line py-3 pl-4",
        marked && "marker-y",
        muted && "text-faint",
      )}
    >
      {children}
    </div>
  );
}

/**
 * BookFlow: an order accepted, its repeat blocked, and an order paused for a missing cover.
 *
 * Input: none. Output: a Canvas with three rows.
 */
export function BookFlowVisual() {
  // The first sample order, and the first one with no cover (falling back to the second).
  const [first, missingCover] = [
    sampleBookOrders[0],
    sampleBookOrders.find((o) => !o.hasCover) ?? sampleBookOrders[1],
  ];
  const rows = [
    { order: first, chip: <Chip tone="ok">Queued</Chip> },
    { order: first, chip: <Chip tone="warn">Duplicate blocked</Chip>, muted: true },
    { order: missingCover, chip: <Chip tone="warn">Cover missing</Chip>, marked: true },
  ];
  return (
    <Canvas>
      <div className="border-t border-line">
        {rows.map(({ order, chip, muted, marked }, i) => (
          <Row key={i} index={i} muted={muted} marked={marked}>
            {/* Narrow canvas: the title alone, wrapping if it must, so the tag keeps its full label. */}
            <span className="min-w-0">
              <span
                className={cn(
                  "mr-3 hidden font-mono @min-[26rem]:inline",
                  muted ? "text-faint" : "text-muted",
                )}
              >
                {order.ref}
              </span>
              <span>{order.title}</span>
            </span>
            {chip}
          </Row>
        ))}
      </div>
    </Canvas>
  );
}

/**
 * ScentHunt: chosen preferences and the top three blends with their rule scores.
 *
 * Input: none. Output: a Canvas with preference chips and three scored rows with bars.
 */
export function ScentHuntVisual() {
  // Fixed example preferences; the "Under PKR 8,000" chip below must match maxPrice.
  const prefs = { family: "Woody", occasion: "Evening", maxPrice: 8000 } as const;
  const top = rankBlends(sampleBlends, prefs).slice(0, 3);
  const max = 5; // family (+3) + occasion (+2)
  return (
    <Canvas>
      <div className="flex flex-wrap gap-2">
        <Chip tone="brand">{prefs.family}</Chip>
        <Chip tone="brand">{prefs.occasion}</Chip>
        {/* Narrow previews (phones, three columns at 1024px) keep the chips on one line. */}
        <span className="hidden @min-[19rem]:contents">
          <Chip tone="ok">Under PKR 8,000</Chip>
        </span>
      </div>
      <div className="flex flex-col @min-[19rem]:mt-1">
        {top.map((r, i) => (
          <div
            key={r.blend.name}
            data-card-row
            style={{ "--i": i } as CSSProperties}
            className="border-b border-line py-2.5 last:border-b-0 @min-[19rem]:py-3"
          >
            <span className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 truncate">
                <span className="font-mono text-faint">{String(i + 1).padStart(2, "0")}</span>
                <span className={cn("ml-3", i === 0 ? "text-ink" : "text-muted")}>
                  {r.blend.name}
                </span>
              </span>
              <span className="shrink-0 font-mono text-meta text-muted">
                {i === 0 && <span className="hidden @min-[19rem]:inline">Top match · </span>}
                Score {r.score}
              </span>
            </span>
            <span className="mt-2 block h-1 rounded-full bg-ink/10">
              <span
                data-grow="x"
                className={cn("block h-full rounded-full", i === 0 ? "bg-lavender" : "bg-ink/30")}
                style={{ width: `${(r.score / max) * 100}%`, "--i": i } as CSSProperties}
              />
            </span>
          </div>
        ))}
      </div>
    </Canvas>
  );
}

/**
 * Retail analytics: delivered and returned orders for each city in the 72-order sample. Columns
 * from a 19rem-wide canvas, where every city name fits under its bars; narrower (phones up to
 * about 400px), one row per city with the name beside two horizontal bars, so no name is cut off.
 *
 * Input: none. Output: a Canvas with a legend and both bar layouts (CSS shows one).
 */
export function RetailVisual() {
  const rows = summarizeByCity(sampleRetailOrders);
  // Bars are scaled to the city with the most delivered orders, which also gets the highlight.
  const max = Math.max(...rows.map((r) => r.deliveredCount));
  const leading = rows.find((r) => r.deliveredCount === max);
  /** A count as a percentage of `max`, for bar widths and heights. */
  const pct = (n: number) => `${(n / max) * 100}%`;
  /** Delivered bar colour: lavender for the leading city, neutral for the rest. */
  const deliveredTone = (r: (typeof rows)[number]) => (r === leading ? "bg-lavender" : "bg-ink/45");
  return (
    <Canvas className="gap-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-meta text-muted">
        <span className="flex items-center gap-2">
          <span className="size-2 rounded-xs bg-ink/45" /> Delivered
        </span>
        <span className="flex items-center gap-2">
          <span className="size-2 rounded-xs bg-ink/20" /> Returned
        </span>
      </div>

      {/* Narrow canvas: rows */}
      <div className="flex flex-col gap-3 @min-[19rem]:hidden">
        {rows.map((r, i) => (
          <div key={r.city} className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-3">
            <span className="text-meta text-faint">{r.city}</span>
            <span className="flex flex-col gap-1 border-l border-line-strong">
              <span
                data-grow="x"
                className={cn("h-2 rounded-r-tag", deliveredTone(r))}
                style={{ width: pct(r.deliveredCount), "--i": i } as CSSProperties}
              />
              <span
                data-grow="x"
                className="h-2 rounded-r-tag bg-ink/20"
                style={{ width: pct(r.returnedCount), "--i": i } as CSSProperties}
              />
            </span>
          </div>
        ))}
      </div>

      {/* Wider canvas: columns, names underneath */}
      <div className="hidden h-[55%] items-end gap-[4%] border-b border-line-strong @min-[19rem]:flex">
        {rows.map((r, i) => (
          <div key={r.city} className="flex h-full flex-1 items-end justify-center gap-0.5">
            <span
              data-grow="y"
              className={cn("w-1/2 max-w-8 rounded-t-tag", deliveredTone(r))}
              style={{ height: pct(r.deliveredCount), "--i": i } as CSSProperties}
            />
            <span
              data-grow="y"
              className="w-1/2 max-w-8 rounded-t-tag bg-ink/20"
              style={{ height: pct(r.returnedCount), "--i": i } as CSSProperties}
            />
          </div>
        ))}
      </div>
      <div className="hidden gap-[4%] text-center text-meta text-faint @min-[19rem]:flex">
        {rows.map(({ city: c }) => (
          <span key={c} className="flex-1 truncate">
            {c}
          </span>
        ))}
      </div>
    </Canvas>
  );
}

/** The illustration for each project slug that has a prototype; others use ResearchVisual. */
export const projectVisuals: Record<string, () => ReactNode> = {
  bookflow: BookFlowVisual,
  scenthunt: ScentHuntVisual,
  "retail-analytics": RetailVisual,
};

/**
 * Placeholder art for projects whose details are not yet published: a document being drafted.
 *
 * Input: none. Output: a Canvas with a dashed box of grey text lines.
 */
export function ResearchVisual() {
  return (
    <Canvas className="items-center">
      <div className="flex w-[58%] max-w-[13rem] flex-col gap-3 rounded-md border border-dashed border-line-strong p-4">
        <span className="h-2 w-2/3 rounded-full bg-ink/20" />
        <span className="h-2 w-full rounded-full bg-ink/10" />
        <span className="h-2 w-5/6 rounded-full bg-ink/10" />
        <span className="h-2 w-1/2 rounded-full bg-ink/10" />
      </div>
    </Canvas>
  );
}

/**
 * Renders a picture at a smaller scale inside a fixed box, so nothing is cropped.
 *
 * Input: `scale` (e.g. 0.6 for 60%) and `children` (the picture).
 * Output: an absolutely positioned, CSS-scaled wrapper.
 *
 * Why: the picture is laid out at full size (100% / scale) then shrunk, so it looks the same
 * as the large version, just smaller.
 */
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

/**
 * The three prototype pictures as one collage (kept for older callers; flat tiles).
 *
 * Input: none. Output: an aria-hidden two-column grid: BookFlow wide on top, the other two below.
 */
export function WorkCollage() {
  const tile = "relative overflow-hidden rounded-card border border-line bg-surface";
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
