/**
 * @file The About page's hero pixel illustration: the studio card.
 *
 * What it does: draws a floating "About this studio" window with the logo, the studio's name
 * and three facts, plus two floppy disks, in a desktop and a phone composition.
 *
 * Why it exists: gives the About hero its own retro picture that also states key facts.
 * Name, location and tagline come from lib/site so they stay in one place.
 */
import Image from "next/image";
import { site } from "@/lib/site";
import mark from "@/public/brand/aidis-mark-white.png";
import { Canvas, type Vars } from "./primitives";

/** The three facts listed on the studio card. */
const facts = [
  { term: "Based in", detail: site.location },
  { term: "Works with", detail: "Startups, online retailers and growing businesses" },
  { term: "Starts with", detail: "A paid pilot on one workflow" },
] as const;

/**
 * A floating pixel floppy disk.
 *
 * Input: `x`, `y` (position in em), `rotate` (degrees) and `delay` (animation offset, seconds).
 * Output: a positioned <span>; the two inner spans are the disk's shutter and label in CSS.
 */
function Floppy({ x, y, rotate, delay }: { x: number; y: number; rotate: number; delay: number }) {
  return (
    <span
      className="px-floppy px-float"
      style={{ left: `${x}em`, top: `${y}em`, "--r": `${rotate}deg`, "--d": `${delay}s` } as Vars}
    >
      <span />
      <span />
    </span>
  );
}

/**
 * The studio logo in a square box.
 *
 * Input: `size`, the box's width and height in em.
 * Output: a box holding the white AIDIS mark image.
 */
function StudioLogo({ size }: { size: number }) {
  return (
    <span className="px-logo-box" style={{ width: `${size}em`, height: `${size}em` }}>
      <span className="relative block size-full">
        <Image
          // Empty alt: the studio name is written next to the logo.
          src={mark}
          alt=""
          fill
          sizes="64px"
          className="object-contain"
        />
      </span>
    </span>
  );
}

/**
 * "About this studio" as a floating cream window: the supplied logo, the full name and three facts
 * from the company profile. Desktop: logo row over a two-column fact list. Phones: a narrower card
 * with each label above its fact, set larger so it stays readable.
 *
 * Input: none.
 * Output: both canvases; CSS shows the desktop or phone one depending on screen width.
 */
export function AboutArt() {
  return (
    <>
      <Canvas
        // Desktop and tablet composition.

        variant="desk"
        w={36}
        h={20}
        max={0.95}
        motion="about"
        label="About this studio"
        bits={[
          [35, 3, 0.4],
          [0.5, 14, 1.9],
          [12, 19.25, 2.8],
        ]}
      >
        <Floppy x={0} y={0} rotate={-6} delay={0.8} />
        <div
          className="pw px-float px-about"
          style={{ left: "1.75em", top: "1.25em", width: "32em" } as Vars}
        >
          <div className="pw-bar">
            <span className="pw-box" />
            <span className="pw-tab">About this studio</span>
            <span className="pw-box pw-box-end" />
          </div>
          <div className="px-about-body">
            <div className="px-about-head">
              <StudioLogo size={3.25} />
              <span>
                <span className="px-about-name">{site.name}</span>
                <span className="px-about-sub">{site.fullName}</span>
              </span>
            </div>
            <dl className="px-about-facts">
              {facts.map((f) => (
                <div key={f.term}>
                  <dt>{f.term}</dt>
                  <dd>{f.detail}</dd>
                </div>
              ))}
            </dl>
            <p className="px-about-foot">{site.tagline}</p>
          </div>
        </div>
        <Floppy x={32.5} y={15.75} rotate={6} delay={2} />
      </Canvas>
      <Canvas
        // Phone composition: no tagline footer and only one floppy, to fit the narrow card.

        variant="mob"
        w={25}
        h={20.5}
        padX={2.625}
        motion="about"
        label="About this studio"
        bits={[[21.5, 0.5, 0.4]]}
      >
        <Floppy x={0} y={0} rotate={-6} delay={0.8} />
        <div
          className="pw px-float px-about px-about-mob"
          style={{ left: "0.75em", top: "1em", width: "18.5em" } as Vars}
        >
          <div className="pw-bar">
            <span className="pw-box" />
            <span className="pw-tab">About this studio</span>
            <span className="pw-box pw-box-end" />
          </div>
          <div className="px-about-body">
            <div className="px-about-head">
              <StudioLogo size={2.5} />
              <span>
                <span className="px-about-name">{site.name}</span>
                <span className="px-about-sub">{site.fullName}</span>
              </span>
            </div>
            <dl className="px-about-facts">
              {facts.map((f) => (
                <div key={f.term}>
                  <dt>{f.term}</dt>
                  <dd>{f.detail}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </Canvas>
    </>
  );
}
