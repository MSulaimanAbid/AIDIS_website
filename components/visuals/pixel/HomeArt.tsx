/**
 * @file The homepage's hero pixel illustration: the pixel AIDIS mark.
 *
 * What it does: draws the client's pixel mark in cream with a stepped purple shadow, on a
 * purple platform, floating in a desktop and a phone composition.
 *
 * Why it exists: the brand mark is the homepage hero's main picture.
 */
import { pixelMark } from "./pixel-mark-data";
import { Canvas, type Vars } from "./primitives";

/**
 * The client's pixel AIDIS mark (public/brand/aidis-mark-pixel.svg), unchanged in cream, over a
 * solid purple pixel shadow `depth` pixels deep (the site's offset shadow, built from the mark).
 *
 * Input: `depth`, how many pixels the shadow extends down and right.
 * Output: an aria-hidden SVG of the mark and its shadow.
 */
function PixelMarkSvg({ depth }: { depth: number }) {
  const m = pixelMark;
  return (
    <svg
      className="px-mark"
      // Grow the viewBox by `depth` so the shadow is not clipped.
      viewBox={`0 0 ${m.w + depth} ${m.h + depth}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {
        // One purple copy per shadow pixel, furthest first, so together they form a solid
        // stepped shadow; the cream mark is drawn last, on top.
        Array.from({ length: depth }, (_, i) => depth - i).map((k) => (
          <path key={k} d={m.d} fill="#6b35a8" transform={`translate(${k} ${k})`} />
        ))
      }
      <path d={m.d} fill="#f5eedc" />
    </svg>
  );
}

/**
 * The mark and its purple platform as one piece: they float together, the platform centred under
 * the mark at a fixed gap, both sized from the mark's height (`size`, em).
 *
 * Input: `size` (mark height in em) and `depth` (shadow depth in pixels).
 * Output: a <div> holding the mark SVG and the platform.
 */
function LogoStack({ size, depth }: { size: number; depth: number }) {
  return (
    <div className="px-logo-stack" style={{ "--L": size } as Vars}>
      <PixelMarkSvg depth={depth} />
      <span className="px-platform" />
    </div>
  );
}

/**
 * Homepage: the pixel AIDIS mark floating gently up and down over its ground shadow (no turning
 * or hover movement, client request). Desktop gives it room and four loose pixels; phones their
 * own size, a shallower shadow and three pixels.
 *
 * Input: none.
 * Output: both canvases; CSS shows the desktop or phone one depending on screen width.
 */
export function HomeArt() {
  return (
    <>
      {/* Desktop: sized by the space's height (mark and platform about 85% of it). */}
      <Canvas
        variant="desk"
        w={22}
        h={25}
        motion="home"
        className="px-home"
        bits={[
          [1, 4, 0],
          [20, 2.5, 1.3],
          [20.5, 14, 2.2],
          [2, 15, 3.1],
        ]}
      >
        <LogoStack size={19} depth={3} />
      </Canvas>
      {/* Phones: its own size (about 60% of the screen width), still the main focus. */}
      <Canvas
        variant="mob"
        w={14}
        h={15.5}
        motion="home"
        className="px-home"
        bits={[
          [0.5, 2, 0],
          [13, 9.5, 1.6],
          [12.5, 1, 2.6],
        ]}
      >
        <LogoStack size={12} depth={2} />
      </Canvas>
    </>
  );
}
