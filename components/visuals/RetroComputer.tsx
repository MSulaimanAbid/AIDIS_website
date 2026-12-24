import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";

/*
 * Hero illustration (concept video): a cream retro computer whose screen shows three small software
 * panels (a model file, a pipeline and a terminal), with an INSIGHT.TXT note and an AUTOMATE progress
 * window floating at its corners. Built in code and sized in container units (globals.css
 * .retro-pc), so it scales with its column and stays sharp. The terminal types once, the progress
 * squares fill once and a dot travels the pipeline; reduced motion shows the finished state.
 * Decorative: the whole figure is hidden from assistive technology, and its words are illustration
 * only (no data, client or result).
 */

/** A small window inside the illustration: outline, lavender or purple bar with a tab label. */
function MiniWindow({
  label,
  bar = "purple",
  className,
  bodyClassName,
  children,
}: {
  label: string;
  bar?: "purple" | "lavender";
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("border-2 border-outline", className)}>
      <div
        className={cn(
          "flex items-center gap-[1cqw] border-b-2 border-outline px-[1cqw] py-[0.5cqw]",
          bar === "purple" ? "bg-titlebar" : "bg-lavender-fill",
        )}
      >
        <span className="size-[1.6cqw] shrink-0 border-2 border-outline bg-cream" />
        <span className="truncate pixel text-[1.5cqw] leading-none [letter-spacing:0.06em] text-cream-ink">
          <span className={cn("px-[0.6cqw]", bar === "purple" && "bg-cream")}>{label}</span>
        </span>
      </div>
      <div className={bodyClassName}>{children}</div>
    </div>
  );
}

/** Rows of coloured bars standing in for code (widths in % of the panel). */
const codeRows: ReadonlyArray<ReadonlyArray<[number, "lav" | "cream" | "purple"]>> = [
  [
    [22, "lav"],
    [34, "cream"],
    [18, "cream"],
  ],
  [
    [10, "purple"],
    [40, "cream"],
  ],
  [
    [16, "lav"],
    [22, "cream"],
    [28, "purple"],
  ],
  [
    [8, "purple"],
    [30, "lav"],
    [20, "cream"],
  ],
  [
    [26, "cream"],
    [14, "lav"],
  ],
  [
    [12, "lav"],
    [36, "cream"],
  ],
];
const barColour = { lav: "bg-lavender-fill", cream: "bg-cream", purple: "bg-titlebar" } as const;

export function RetroComputer({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("retro-pc relative w-full", className)}>
      <div className="relative aspect-[20/17] w-full">
        {/* Sparkles around the machine. */}
        <span className="sparkle top-[18%] left-[2%]" />
        <span className="sparkle top-[44%] right-[1%] [animation-delay:1.1s]" />
        <span className="sparkle right-[18%] bottom-[4%] [animation-delay:2s]" />

        {/* Monitor */}
        <div className="absolute top-[8%] left-[8%] h-[66%] w-[80%] border-2 border-outline bg-cream shadow-[1.6cqw_1.6cqw_0_0_var(--color-rule)]">
          <div className="absolute inset-x-[4%] top-[5%] bottom-[15%] flex flex-col gap-[1.4cqw] border-2 border-outline bg-[#0c0418] p-[1.4cqw]">
            <div className="flex items-center gap-[2cqw] bg-cream px-[1cqw] py-[0.4cqw] pixel text-[1.45cqw] leading-none text-cream-ink">
              <span className="size-[1.4cqw] bg-cream-ink" />
              <span>File</span>
              <span>Model</span>
              <span>Data</span>
              <span>Run</span>
            </div>
            <div className="grid flex-1 grid-cols-2 gap-[1.4cqw]">
              <MiniWindow
                label="Model.py"
                bar="lavender"
                className="bg-panel"
                bodyClassName="flex flex-col gap-[1.1cqw] p-[1.4cqw]"
              >
                {codeRows.map((row, i) => (
                  <span key={i} className="flex gap-[0.8cqw]">
                    {row.map(([w, c], j) => (
                      <span
                        key={j}
                        className={cn("h-[1.2cqw]", barColour[c])}
                        style={{ width: `${w}%` }}
                      />
                    ))}
                  </span>
                ))}
              </MiniWindow>
              <MiniWindow
                label="Pipeline"
                bar="lavender"
                className="bg-panel"
                bodyClassName="relative h-[calc(100%-3.2cqw)]"
              >
                <svg viewBox="0 0 100 70" className="absolute inset-0 size-full" fill="none">
                  <g stroke="#b99aff" strokeWidth="2">
                    <path d="M22 18H78M50 18V35M22 52H78M50 35V52" />
                  </g>
                  <g stroke="#f5eedc" strokeWidth="2.5" fill="#170332">
                    <rect x="12" y="10" width="16" height="16" />
                    <rect x="72" y="10" width="16" height="16" />
                    <rect x="42" y="27" width="16" height="16" />
                    <rect x="12" y="44" width="16" height="16" />
                    <rect x="72" y="44" width="16" height="16" />
                  </g>
                </svg>
                <span
                  className="pipe-dot absolute top-[22%] left-[38%] size-[1.4cqw] bg-cream"
                  style={{ "--travel": "6cqw" } as CSSProperties}
                />
              </MiniWindow>
            </div>
            <MiniWindow
              label="Terminal"
              bar="lavender"
              className="bg-panel"
              bodyClassName="flex flex-col gap-[0.6cqw] px-[1.4cqw] py-[1cqw] font-mono text-[1.7cqw] leading-tight text-lavender"
            >
              <span className="type-line">&gt; load sales_data.csv</span>
              <span className="type-line">&gt; clean &amp; join tables</span>
              <span className="type-line">&gt; build report_</span>
            </MiniWindow>
          </div>
          {/* Chin: name plate, drive slot and power light. */}
          <span className="absolute bottom-[4%] left-[5%] pixel text-[1.6cqw] leading-none text-cream-ink">
            AIDIS
          </span>
          <span className="absolute bottom-[5.5%] left-[38%] h-[1.4cqw] w-[24%] bg-cream-ink" />
          <span className="absolute right-[5%] bottom-[5%] size-[1.6cqw] bg-titlebar" />
        </div>

        {/* Stand */}
        <div className="absolute top-[74%] left-[42%] h-[6%] w-[12%] border-x-2 border-outline bg-cream-shade" />
        <div className="absolute top-[80%] left-[30%] h-[5%] w-[36%] border-2 border-outline bg-cream shadow-[1.2cqw_1.2cqw_0_0_var(--color-rule)]" />

        {/* INSIGHT.TXT note, lower left */}
        <MiniWindow
          label="Insight.txt"
          className="absolute top-[50%] left-0 w-[34%] bg-cream shadow-[1.2cqw_1.2cqw_0_0_var(--color-rule)]"
          bodyClassName="pixel flex flex-col gap-[0.9cqw] p-[1.4cqw] text-[1.5cqw] leading-none text-cream-ink"
        >
          {["Data cleaned", "Pattern found", "Report ready"].map((t) => (
            <span key={t} className="flex items-center gap-[1cqw]">
              <span className="size-[1.2cqw] shrink-0 bg-titlebar" />
              {t}
            </span>
          ))}
        </MiniWindow>

        {/* AUTOMATE progress, upper right */}
        <MiniWindow
          label="Automate"
          className="absolute top-0 right-0 w-[33%] bg-cream shadow-[1.2cqw_1.2cqw_0_0_var(--color-rule)]"
          bodyClassName="flex flex-col gap-[1cqw] p-[1.4cqw]"
        >
          <span className="flex gap-[0.7cqw]">
            {Array.from({ length: 8 }, (_, i) => (
              <span
                key={i}
                className="fill-square size-[2.4cqw] border-2 border-outline"
                style={{ "--i": i } as CSSProperties}
              />
            ))}
          </span>
          <span className="pixel text-[1.4cqw] leading-none text-cream-ink">Running</span>
        </MiniWindow>
      </div>
    </div>
  );
}
