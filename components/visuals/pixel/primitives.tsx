/**
 * @file Shared drawing pieces for the hero pixel illustrations: the canvas, small retro
 * windows, bar charts, dashed wires and folders.
 *
 * Hero pixel illustrations (Dec 2026 hero brief). Each page has two compositions: one drawn for
 * desktop and tablet screens and one drawn for phones (below 768px), not a shrunk copy of it.
 *
 * Every composition is a fixed "canvas" measured in em (`--w` × `--h`), and the canvas font size
 * is the largest that fits the space the hero leaves for it (app/styles/pixel-art.css .px-canvas), capped at
 * 18px. So the whole drawing, text included, keeps its proportions, and the phone canvases are
 * designed at phone size: on a 390px phone they render at about 16px per em, close to 1:1.
 *
 * Why it exists: the five page illustrations (HomeArt, AboutArt…) are built from these pieces,
 * so they share one look and one animation system. The look and motion live in pixel-art.css.
 */
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Inline style that also allows CSS custom properties such as `--w` or `--d`. */
export type Vars = CSSProperties & Record<`--${string}`, string | number>;

/** Which page's float/tilt/sway animation a canvas uses. */
export type Motion = "home" | "about" | "services" | "work" | "contact";

/**
 * A drawing canvas. Its contents move as one floating 3D object (`motion` picks the page's own
 * float, tilt and sway, app/styles/pixel-art.css), over a ground shadow that shrinks as it rises; `bits` are
 * loose pixels around it, each drifting on its own path and beat.
 *
 * Input: `variant` ("desk" or "mob" composition), `w` and `h` (size in em), optional `max`,
 * `motion`, `padX`, `bits`, `label`, `className`, and `children` (the drawing).
 * Output: the canvas <div> with shadow, tilting body and loose pixels.
 *
 * Why: one wrapper handles sizing, motion and accessibility for every illustration.
 */
export function Canvas({
  variant,
  w,
  h,
  max,
  motion,
  padX = 0,
  bits = [],
  label,
  className,
  children,
}: {
  variant: "desk" | "mob";
  w: number;
  h: number;
  /** Largest em size in rem (default 1.125rem on desktop, 1.5rem on phones). */
  max?: number;
  motion: Motion;
  /** Empty margin left and right of the drawing (em): makes it narrower on the screen. */
  padX?: number;
  /** Loose pixels: [left em, top em, delay s]. */
  bits?: readonly (readonly [number, number, number])[];
  /** Accessible name when the drawing is informative; decorative otherwise. */
  label?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn("px-canvas", variant === "desk" ? "px-desk" : "px-mob", className)}
      data-motion={motion}
      // Size goes to CSS as variables; `--max` is only set when a cap is given.
      style={{ "--w": w, "--h": h, ...(max ? { "--max": `${max}rem` } : {}) } as Vars}
      // Named group when the drawing carries meaning, otherwise hidden from screen readers.
      {...(label ? { role: "group", "aria-label": label } : { "aria-hidden": true })}
    >
      <span aria-hidden="true" className="px-shadow" />
      <div className="px-tilt">
        <div className="px-body" style={padX ? { insetInline: `${padX}em` } : undefined}>
          {children}
        </div>
      </div>
      {bits.map(([x, y, d]) => (
        <span
          key={`${x}-${y}`}
          aria-hidden="true"
          className="px-bit"
          style={{ left: `${x}em`, top: `${y}em`, "--d": `${d}s` } as Vars}
        />
      ))}
    </div>
  );
}

/**
 * A small retro window placed on the canvas (em units), floating on its own beat.
 *
 * Input: `x`, `y` (position in em), `w` and optional `h` (size in em), `label` (title bar
 * text), `dark` (dark style), `delay` (animation offset in seconds), `className`, `children`.
 * Output: a positioned window <div> with a title bar and body.
 */
export function PWin({
  x,
  y,
  w,
  h,
  label,
  dark = false,
  delay = 0,
  className,
  children,
}: {
  x: number;
  y: number;
  w: number;
  h?: number;
  label: string;
  dark?: boolean;
  delay?: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn("pw px-float", dark && "pw-dark", className)}
      style={
        {
          left: `${x}em`,
          top: `${y}em`,
          width: `${w}em`,
          height: h ? `${h}em` : undefined,
          "--d": `${delay}s`,
        } as Vars
      }
    >
      <div className="pw-bar">
        <span className="pw-box" />
        <span className="pw-tab">{label}</span>
        <span className="pw-box pw-box-end" />
      </div>
      <div className="pw-body">{children}</div>
    </div>
  );
}

/**
 * A bar chart; heights in %.
 *
 * Input: `values` (one height per bar, 0–100) and optional `className`.
 * Output: a <div> of bars; `--i` lets the CSS stagger their animation.
 */
export function Bars({ values, className }: { values: readonly number[]; className?: string }) {
  return (
    <div className={cn("pw-bars", className)}>
      {values.map((v, i) => (
        <span key={i} style={{ height: `${v}%`, "--i": i } as Vars} />
      ))}
    </div>
  );
}

/**
 * A dashed connector between two canvas points (em), drawn under the windows.
 *
 * Input: `lines`, each [x1, y1, x2, y2]. These are units of the SVG's 0–100 viewBox, which is
 * stretched over the SVG's box (preserveAspectRatio="none").
 * Output: an SVG with one elbow path per line.
 */
export function Wires({ lines }: { lines: readonly [number, number, number, number][] }) {
  return (
    <svg className="px-wires" viewBox="0 0 100 100" preserveAspectRatio="none">
      {lines.map(([x1, y1, x2, y2]) => (
        <path
          key={`${x1}-${y1}-${x2}-${y2}`}
          // Elbow: across to the midpoint, down (or up) to y2, then across to x2.
          d={`M${x1} ${y1}H${(x1 + x2) / 2}V${y2}H${x2}`}
          // Keep the dash width even though the viewBox is stretched.
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
}

/**
 * A floating pixel folder icon.
 *
 * Input: `x`, `y` (position in em) and `delay` (animation offset in seconds).
 * Output: a positioned <span>; its look is drawn by .px-folder in CSS.
 */
export function Folder({ x, y, delay = 0 }: { x: number; y: number; delay?: number }) {
  return (
    <span
      className="px-folder px-float"
      style={{ left: `${x}em`, top: `${y}em`, "--d": `${delay}s` } as Vars}
    />
  );
}
