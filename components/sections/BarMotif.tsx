import { cn } from "@/lib/cn";

/*
 * Rising-bars motif taken from the company profile cover, flattened: neutral steps of the text
 * colour with one lavender bar (the tallest). Pure CSS: the bars grow once on load with a short
 * stagger; with reduced motion they simply appear at full height. Decorative only.
 */
const bars = [
  { height: "28%", color: "bg-ink/10" },
  { height: "54%", color: "bg-ink/15" },
  { height: "40%", color: "bg-ink/20" },
  { height: "78%", color: "bg-ink/25" },
  { height: "100%", color: "bg-lavender" },
];

export function BarMotif({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("flex h-full items-end gap-[6%]", className)}>
      {bars.map((bar, i) => (
        <span
          key={i}
          className={cn("block flex-1 origin-bottom animate-grow rounded-t-tag", bar.color)}
          style={{ height: bar.height, animationDelay: `${120 + i * 90}ms` }}
        />
      ))}
    </div>
  );
}
