/**
 * @file Studio-themed pieces for the About page.
 *
 * What it does: exports the "dev keyboard" of tools and the "About this
 * studio" ID card (with decorative CSS floppy disks).
 *
 * Why it exists: these retro illustrations present real company-profile facts
 * (tools, location, audience, how work starts) without logos or invented claims.
 */
import Image from "next/image";
import { Window } from "@/components/ui/Window";
import { cn } from "@/lib/cn";
import { site } from "@/lib/site";
import mark from "@/public/brand/aidis-mark-white.png";

/**
 * The company profile's tools as cream keycaps on a dark "dev keyboard" (About page, Technology
 * expertise). No logos, levels or claims.
 *
 * Input: optional `className` for the outer window.
 * Output: a window with a decorative header and a labelled list of tool keycaps.
 *
 * Why: lists the tools the studio uses in a playful but readable way.
 */
export function DevKeyboard({ className }: { className?: string }) {
  return (
    <div className={cn("window on-panel p-4 sm:p-6", className)}>
      <div
        aria-hidden="true"
        className="mb-4 flex items-center justify-between pixel text-pixel text-faint"
      >
        <span>AIDIS · Dev keyboard</span>
        <span className="flex gap-1.5">
          <span className="size-2 bg-faint" />
          <span className="size-2 bg-faint" />
          <span className="size-2 bg-faint" />
        </span>
      </div>
      <ul
        aria-label="Development tools"
        data-reveal="stagger"
        className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7 lg:gap-4"
      >
        {site.tools.map((tool) => (
          <li
            key={tool}
            className="keycap flex min-h-14 items-center justify-center bg-cream px-2 text-center pixel text-pixel text-cream-ink"
          >
            {tool}
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * A floppy disk drawn in CSS (decoration around the studio card).
 *
 * Input: optional `className` to position and rotate it.
 * Output: an aria-hidden, absolutely positioned floppy shape (shutter and label).
 *
 * Why: adds retro character around the card without an image file.
 */
function Floppy({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "absolute block size-14 border-2 border-outline bg-lavender-fill shadow-px-sm",
        className,
      )}
    >
      <span className="absolute inset-x-2.5 top-0 h-5 border-x-2 border-b-2 border-outline bg-cream" />
      <span className="absolute inset-x-2 bottom-1.5 h-4 border-2 border-outline bg-cream" />
    </span>
  );
}

/**
 * "About this studio": an ID card with the supplied logo and three facts from the company profile
 * (About page first screen).
 *
 * Input: none (reads `site` details).
 * Output: a window styled as an ID card with logo, three facts and the tagline.
 *
 * Why: summarises who AIDIS is at a glance on the About page's first screen.
 */
export function StudioCard() {
  const facts = [
    { term: "Based in", detail: site.location },
    { term: "Works with", detail: "Startups, online retailers and growing businesses" },
    { term: "Starts with", detail: "A paid pilot on one workflow" },
  ];
  return (
    // `hero-fit-19`: in the About hero below 1024px it shows only where the screen has room.
    // Tighter on phones so it shares the first screen with the heading.
    <div className="hero-fit-19 relative mx-2 my-3 sm:mx-6 sm:my-6">
      <Floppy className="-top-6 -left-5 -rotate-6" />
      <Floppy className="-right-4 -bottom-6 rotate-6" />
      <Window label="About this studio" className="relative shadow-px-lg">
        <div className="p-4 sm:p-6">
          {/* Phones: the logo row is left out (the AIDIS heading sits right above the panel). */}
          <div className="flex items-center gap-4 border-b-2 border-outline pb-4 max-sm:hidden sm:pb-5">
            <span className="relative block size-12 shrink-0 border-2 border-outline bg-deep p-2 sm:size-16">
              <span className="relative block size-full">
                <Image
                  // Empty alt: decorative, the studio name is written next to it.
                  src={mark}
                  alt=""
                  fill
                  sizes="48px"
                  className="object-contain"
                />
              </span>
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="font-display text-2xl tracking-wide uppercase">{site.name}</span>
              <span className="pixel text-[0.625rem] leading-4 text-muted">{site.fullName}</span>
            </span>
          </div>
          <dl
            // A description list pairs each label ("Based in") with its value.
            className="flex flex-col gap-2.5 sm:mt-4 sm:gap-3"
          >
            {facts.map((f) => (
              <div
                key={f.term}
                className="grid grid-cols-[6rem_minmax(0,1fr)] gap-3 sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-4"
              >
                <dt className="pt-0.5 pixel text-pixel text-muted">{f.term}</dt>
                <dd className="font-bold text-ink">{f.detail}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 border-t-2 border-dashed border-line-strong pt-3 pixel text-[0.625rem] leading-4 text-faint sm:mt-5 sm:pt-4">
            {site.tagline}
          </p>
        </div>
      </Window>
    </div>
  );
}
