/**
 * @file The site's small pixel glyphs (arrow and cross).
 *
 * The site's small pixel glyphs, drawn on a tiny grid with crisp edges and filled with the current
 * text colour. Decorative: always hidden from assistive technology (the control around them
 * carries the name).
 *
 * Why it exists: text characters like ▸ and ✕ render differently per font;
 * tiny SVGs look identical everywhere and match the pixel style.
 */
import { cn } from "@/lib/cn";

/**
 * ▸ after a button or link label: a small solid pixel triangle (rotate it for ▾).
 *
 * Input: optional `className` (e.g. "rotate-90").
 * Output: an aria-hidden SVG triangle in `currentColor`.
 *
 * Why: marks buttons that move the visitor somewhere.
 */
export function PixelArrow({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 6 8"
      aria-hidden="true"
      focusable="false"
      className={cn("h-2.5 w-2 shrink-0", className)}
      // No anti-aliasing, so the pixel steps stay sharp.
      shapeRendering="crispEdges"
    >
      <path d="M0 0h2v1h1v1h1v1h1v2H4v1H3v1H2v1H0z" fill="currentColor" />
    </svg>
  );
}

/**
 * ✕ for close boxes and card title bars.
 *
 * Input: optional `className`.
 * Output: an aria-hidden SVG pixel cross in `currentColor`.
 *
 * Why: decoration that makes cards and windows read as retro app windows.
 */
export function PixelCross({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 7 7"
      aria-hidden="true"
      focusable="false"
      className={cn("size-2 shrink-0", className)}
      shapeRendering="crispEdges"
    >
      <path
        d="M0 0h1v1h1v1h1v1h1V2h1V1h1V0h1v1H6v1H5v1H4v1h1v1h1v1h1v1H6V6H5V5H4V4H3v1H2v1H1v1H0V6h1V5h1V4h1V3H2V2H1V1H0z"
        fill="currentColor"
      />
    </svg>
  );
}
