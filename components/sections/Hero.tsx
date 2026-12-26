/**
 * @file The homepage's full-screen first section.
 *
 * What it does: configures the shared `PixelHero` with the homepage's art,
 * typed sentences, tagline and two buttons.
 *
 * Why it exists: keeps the homepage-specific hero content in one place while
 * the layout and animation live in `PixelHero`, shared with the other pages.
 */
import { PixelHero } from "@/components/sections/PixelHero";
import { HomeArt } from "@/components/visuals/pixel/PixelArt";
import { site } from "@/lib/site";

/** The sentences typed on the homepage, one at a time (Dec 2026 hero brief). */
export const homeSentences = [
  "We build intelligent software.",
  "We automate everyday work.",
  "We turn data into clear decisions.",
  "We create tools that help businesses grow.",
] as const;

/**
 * Homepage first screen (Dec 2026 hero brief): the supplied AIDIS mark rebuilt in pixels, floating
 * in the middle; the studio label, the typed sentence and the official tagline lower left; "Explore AIDIS"
 * (down to the services preview) and "Who we are" (the About page) lower right.
 *
 * Input: none.
 * Output: the homepage `PixelHero`.
 *
 * Why: the first screen introduces the studio and offers the two next steps.
 */
export function Hero() {
  return (
    <PixelHero
      page="/"
      labelledBy="hero-title"
      tone="night"
      eyebrow={`${site.name} · ${site.fullName}`}
      sentences={homeSentences}
      footnote={site.tagline}
      // "#services" scrolls down to the services preview on this page.
      primary={{ href: "#services", label: "Explore AIDIS", magnetic: true }}
      secondary={{ href: "/about", label: "Who we are" }}
      art={<HomeArt />}
    />
  );
}
