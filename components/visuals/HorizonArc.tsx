import "./hero-visual.css";
import type { ReactNode } from "react";

/**
 * The glowing horizon arc that used to sit at the foot of first screens (components/layout/Stage,
 * before the Dec 2026 redesign), with the homepage's network of points (HeroVisual) drawn inside
 * it. Not rendered since the redesign removed decorative glows; kept here, with its styles in
 * hero-visual.css, as a backup. Place it inside a `relative isolate overflow-hidden` section.
 */
export function HorizonArc({ children }: { children?: ReactNode }) {
  return (
    <div
      aria-hidden="true"
      className="stage-arc-layer pointer-events-none absolute inset-0 -z-10"
      data-parallax="screen"
      data-parallax-depth="10"
    >
      <div className="stage-arc animate-fade">{children}</div>
    </div>
  );
}
