import { Icon } from "@/components/ui/Icon";
import { exceptionsFirst, reconcile, sampleOrders, samplePayments } from "@/lib/demos/order-review";
import { sampleRetailOrders, summarizeByCity } from "@/lib/demos/retail";
import { formatPKR } from "@/lib/format";
import { cn } from "@/lib/cn";
import { reviewChip } from "./ServiceVisuals";

/**
 * Homepage first-screen visual: a glass app window with the order-review prototype's results and a
 * small floating report card from the retail-analytics prototype. Both are drawn from the demos' own
 * fictional sample data, so the picture always matches what the demos show. The pictured screens
 * are decorative (the live demo is further down the page); only the caption is read out.
 */
export function HomeVisual({ className }: { className?: string }) {
  const { rows, summary } = reconcile(sampleOrders, samplePayments);
  const shown = exceptionsFirst(rows).slice(0, 4);
  const cities = summarizeByCity(sampleRetailOrders).slice(0, 5);
  const max = Math.max(...cities.map((c) => c.deliveredCount));

  return (
    <figure className={cn("relative", className)}>
      <div aria-hidden="true" className="relative">
        {/* Soft violet halo behind the window. */}
        <div className="absolute inset-x-8 inset-y-10 -z-10 rounded-full bg-primary/40 blur-3xl" />

        <div className="rounded-[1.75rem] glass p-2 shadow-[0_40px_80px_-40px_rgb(7_6_10/0.9)]">
          <div className="rounded-[1.35rem] border border-white/8 bg-night/85 p-5 text-[0.8125rem] leading-5 xl:p-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="grid size-8 place-items-center rounded-lg bg-primary text-white">
                  <Icon name="workflow" className="size-4" />
                </span>
                <span>
                  <span className="block font-semibold text-white">Order review</span>
                  <span className="block text-xs text-on-night-muted">
                    Orders vs courier payments
                  </span>
                </span>
              </div>
              <span className="rounded-full glass-soft px-2.5 py-0.5 text-xs font-semibold text-lavender">
                Prototype
              </span>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2">
              {[
                ["Orders", summary.orderCount],
                ["Matched", summary.matchedCount],
                ["To review", summary.exceptionCount],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="rounded-xl border border-white/8 bg-white/4 px-3 py-2.5"
                >
                  <span className="block text-xs text-on-night-muted">{label}</span>
                  <span className="mt-0.5 block text-xl leading-7 font-semibold text-white">
                    {value}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-3 flex flex-col gap-2">
              {shown.map((r, i) => (
                <div
                  key={`${r.orderId}-${i}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-white/3 px-3.5 py-2.5"
                >
                  <span className="min-w-0 truncate text-white">
                    <span className="font-semibold">Order {r.orderId}</span>
                    <span className="text-on-night-muted"> · {formatPKR(r.expected)}</span>
                  </span>
                  {reviewChip(r)}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Floating report card, overlapping the window's lower-left corner from 640px (opaque, so
            the rows beneath never show through). */}
        <div className="float-slow mt-3 rounded-2xl border border-white/12 bg-[#18141f] p-4 text-xs leading-4 shadow-[0_30px_60px_-24px_rgb(7_6_10/0.95)] sm:absolute sm:-bottom-8 sm:left-4 sm:mt-0 sm:w-52 lg:-left-8">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-white">Delivered by city</span>
            <Icon name="chart" className="size-4 text-lavender" />
          </div>
          <div className="mt-3 flex h-14 items-end gap-1.5 border-b border-white/10">
            {cities.map((c, i) => (
              <span
                key={c.city}
                className={cn("flex-1 rounded-t-sm", i === 0 ? "bg-lavender" : "bg-primary-400/80")}
                style={{ height: `${(c.deliveredCount / max) * 100}%` }}
              />
            ))}
          </div>
          <span className="mt-2 block text-on-night-muted">Weekly report · sample</span>
        </div>
      </div>
      <figcaption className="mt-4 text-right text-xs leading-4 text-on-night-muted sm:mt-12">
        Sample screens · fictional data
      </figcaption>
    </figure>
  );
}
