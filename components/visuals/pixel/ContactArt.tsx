/**
 * @file The Contact page's hero pixel illustration: the message envelope.
 *
 * What it does: stacks the envelope's layers (shadow, back, letter, front pocket) from
 * ./envelope-grid.ts as SVGs so CSS can move the letter between back and front.
 *
 * Why it exists: gives the Contact hero a picture of a message about to be sent, in desktop
 * and phone compositions.
 */
import { cn } from "@/lib/cn";
import { Canvas, type Vars } from "./primitives";
import { ENV_H, ENV_W, envBack, envFront, envLetter } from "./envelope-grid";

/**
 * One layer of the envelope as an SVG.
 *
 * Input: `paths` (one `{ fill, d }` per colour), optional `solid` (paint every cell this colour)
 * and `className`.
 * Output: an aria-hidden SVG sized to the envelope grid.
 *
 * Why: each layer must be its own element so the letter can sit between back and front.
 */
function EnvelopeLayer({
  paths,
  solid,
  className,
}: {
  paths: readonly { fill: string; d: string }[];
  /** Paint every cell this colour (the shadow). */
  solid?: string;
  className?: string;
}) {
  return (
    <svg
      className={cn("px-env-layer", className)}
      viewBox={`0 0 ${ENV_W} ${ENV_H}`}
      // No anti-aliasing, so pixel edges stay sharp at any size.
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {paths.map((p) => (
        <path key={p.fill} d={p.d} fill={solid ?? p.fill} />
      ))}
    </svg>
  );
}

/**
 * The envelope as one piece (`--E` = its width in em), over a solid purple pixel shadow.
 *
 * Input: `size`, the envelope's width in em.
 * Output: a <div> with the four layers, back to front.
 */
function Envelope({ size }: { size: number }) {
  return (
    <div className="px-env" style={{ "--E": size } as Vars}>
      <EnvelopeLayer
        // Shadow: the back's shape painted in one colour, offset by CSS.
        paths={envBack}
        solid="#6b35a8"
        className="px-env-shadow"
      />
      <EnvelopeLayer paths={envBack} />
      <EnvelopeLayer paths={envLetter} className="px-env-letter" />
      <EnvelopeLayer paths={envFront} />
    </div>
  );
}

/**
 * Contact: an open pixel envelope floating in the middle of the screen, its letter rising out of
 * the pocket and settling back, like a message about to be sent. Desktop and phones draw the same
 * envelope at their own size, with their own loose pixels.
 *
 * Input: none.
 * Output: both canvases; CSS shows the desktop or phone one depending on screen width.
 */
export function ContactArt() {
  return (
    <>
      <Canvas
        variant="desk"
        w={30}
        h={25}
        motion="contact"
        bits={[
          [1, 5, 0],
          [28, 3, 1.3],
          [28.5, 17, 2.2],
          [0.5, 18.5, 3.1],
        ]}
      >
        <Envelope size={26} />
      </Canvas>
      <Canvas
        variant="mob"
        w={17}
        h={15}
        motion="contact"
        bits={[
          [0.25, 1.5, 0],
          [16, 10.5, 1.6],
          [15.5, 0.5, 2.6],
        ]}
      >
        <Envelope size={15.5} />
      </Canvas>
    </>
  );
}
