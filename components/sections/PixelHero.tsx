/**
 * @file The shared full-screen pixel-art hero used by Home, About, Services and Work.
 *
 * What it does: lays out the page's pixel illustration, floating backdrop
 * pixels, a typed sentence (the page's h1), a footnote and two journey buttons.
 *
 * Why it exists: the four main pages share one hero design; each page only
 * passes its own art, sentences and actions.
 */
import type { ReactNode } from "react";
import { Stage } from "@/components/layout/Stage";
import { HoverTilt } from "@/components/motion/HoverTilt";
import { Typewriter } from "@/components/motion/Typewriter";
import { JourneyButton } from "@/components/ui/JourneyButton";
import { Eyebrow } from "@/components/ui/Section";
import { cn } from "@/lib/cn";

/**
 * A hero action: `#section` scrolls within the page, a route moves to the next page with the
 * shared page transition (components/ui/JourneyButton.tsx).
 */
type Action = { href: string; label: string; magnetic?: boolean };

/** Small pixels drifting over the hero backdrop: [left %, top %, size px, colour, delay s]. */
const pixels: readonly [number, number, number, "cream" | "lavender" | "rule", number][] = [
  [6, 14, 6, "cream", 0],
  [14, 62, 4, "lavender", 1.2],
  [22, 8, 4, "cream", 2.4],
  [31, 40, 6, "rule", 0.6],
  [70, 12, 6, "lavender", 1.8],
  [79, 46, 4, "cream", 3],
  [88, 20, 6, "cream", 0.9],
  [93, 58, 4, "lavender", 2.1],
  // From 768px only (phones keep the backdrop quiet around the smaller art).
  [3, 38, 4, "lavender", 1.5],
  [40, 6, 4, "cream", 2.7],
  [58, 30, 4, "rule", 0.3],
  [64, 70, 6, "rule", 1.1],
  [84, 74, 4, "cream", 2.2],
  [48, 64, 4, "lavender", 3.3],
];

/**
 * The small drifting pixels behind the hero art.
 *
 * Input: none (uses the `pixels` table above).
 * Output: an aria-hidden layer of absolutely placed squares.
 *
 * Why: adds gentle motion and depth to the backdrop; purely decorative.
 */
function FloatingPixels() {
  return (
    <div aria-hidden="true" className="hero-pixels">
      {pixels.map(([left, top, size, tone, delay]) => (
        <span
          key={`${left}-${top}`}
          data-tone={tone}
          // Position, size and a per-pixel delay so they do not all drift in step.
          style={{
            left: `${left}%`,
            top: `${top}%`,
            width: size,
            height: size,
            animationDelay: `${delay}s`,
          }}
        />
      ))}
    </div>
  );
}

/**
 * Full-screen pixel-art hero (Dec 2026 hero brief), shared by Home, About, Services and Work: the
 * page's floating pixel illustration in the middle; below it the label, the typed sentence (the
 * page's h1) and a quiet footnote on the left, and the two actions on the right. Phones keep the
 * same order with the illustration drawn for the phone screen and the actions side by side under
 * the sentence. Each illustration ships a desktop and a phone composition (components/visuals/pixel).
 *
 * Input: `page` (this route), `labelledBy` (h1 id), `tone`, `eyebrow`, `sentences`,
 * `footnote`, `primary` and `secondary` actions, and `art` (the illustration).
 * Output: a full-screen `<Stage>` section labelled by the h1.
 *
 * Why: one implementation of the hero's layout, accessibility (real h1 behind the
 * typewriter) and motion for all main pages.
 */
export function PixelHero({
  page,
  labelledBy,
  tone,
  eyebrow,
  sentences,
  footnote,
  primary,
  secondary,
  art,
}: {
  /** The route this hero is on ("/", "/about"…): the "from" of its page-to-page action. */
  page: string;
  /** id of the h1 (the typed sentence). */
  labelledBy: string;
  /** `night` on the homepage, the deep-purple band on the inner pages (as their sections below). */
  tone: "night" | "deep";
  eyebrow: ReactNode;
  /** Typed one at a time; the first is the h1's text and the static version. */
  sentences: readonly string[];
  footnote: ReactNode;
  /** First action: guides further down this page. */
  primary: Action;
  /** Second action: the next page of the journey. */
  secondary: Action;
  art: ReactNode;
}) {
  return (
    <Stage
      labelledBy={labelledBy}
      // Stage only knows "deep"; "night" uses Stage's default surface plus the screen grid below.
      tone={tone === "deep" ? "deep" : undefined}
      fullScreen
      className={cn("overflow-hidden", tone === "night" && "screen-grid")}
    >
      <FloatingPixels />
      <div className="pixel-hero">
        {/* Idle: the drawing floats and turns; under a mouse it follows the pointer instead. */}
        <HoverTilt className="pixel-hero-art animate-rise [animation-delay:120ms]">{art}</HoverTilt>
        <div className="pixel-hero-foot">
          <div className="stage-stagger flex min-w-0 flex-col items-start gap-3">
            <Eyebrow>{eyebrow}</Eyebrow>
            {/* The h1 is the first sentence as plain text (search engines, screen readers, no
                scripts); the typewriter beside it is the visible, animated copy. */}
            <h1 id={labelledBy} className="sr-only">
              {sentences[0]}
            </h1>
            <Typewriter sentences={sentences} className="w-full" />
            <p className="pixel text-pixel text-faint">{footnote}</p>
          </div>
          <div
            // `from` tells each button which page it starts on, for the page-to-page transition.
            className="pixel-hero-actions animate-rise [animation-delay:200ms]"
          >
            <JourneyButton from={page} href={primary.href} magnetic={primary.magnetic}>
              {primary.label}
            </JourneyButton>
            <JourneyButton from={page} href={secondary.href} variant="cream">
              {secondary.label}
            </JourneyButton>
          </div>
        </div>
      </div>
    </Stage>
  );
}
