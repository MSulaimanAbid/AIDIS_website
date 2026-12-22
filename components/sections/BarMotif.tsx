import { cn } from "@/lib/cn";

/*
 * Rising-bars motif taken from the company profile cover. Pure CSS: bars grow once on load with a
 * short stagger; with reduced motion they simply appear at full height. Decorative only.
 */
const bars = [
  { height: "28%", color: "bg-primary-700" },
  { height: "54%", color: "bg-primary" },
  { height: "40%", color: "bg-[#8d5fd0]" },
  { height: "78%", color: "bg-[#b89af0]" },
  { height: "100%", color: "bg-lavender" },
];

export function BarMotif({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("flex h-full items-end gap-[6%]", className)}>
      {bars.map((bar, i) => (
        <span
          key={i}
          className={cn("block flex-1 origin-bottom animate-grow rounded-t-sm", bar.color)}
          style={{ height: bar.height, animationDelay: `${120 + i * 90}ms` }}
        />
      ))}
    </div>
  );
}
