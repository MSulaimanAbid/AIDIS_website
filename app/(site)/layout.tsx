/**
 * @file Shared layout for every public page (the (site) route group).
 *
 * What it does: wraps each page in the site header and footer and mounts the site-wide
 * extras: the opening animation, the page-switch transition, analytics, scroll reveals,
 * pointer effects and parallax.
 *
 * Why it exists: these pieces must be on every public page, so they live here once instead
 * of in each page.
 */
import type { ReactNode } from "react";
import { Analytics } from "@/components/analytics/Analytics";
import { IntroOverlay } from "@/components/intro/IntroOverlay";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { AppSwitch } from "@/components/motion/AppSwitch";
import { ParallaxLayers } from "@/components/motion/ParallaxLayers";
import { PointerEffects } from "@/components/motion/PointerEffects";
import { RevealObserver } from "@/components/motion/RevealObserver";

/**
 * Layout for the public pages.
 *
 * Input: `children`, the current page.
 * Output: the page inside SiteChrome (header and footer) plus the site-wide effect components.
 *
 * Why: the opening animation is mounted on every public page but only plays where the head
 * script allows it (the homepage, once per tab; components/intro/intro-boot.ts).
 */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <IntroOverlay />
      <SiteChrome>{children}</SiteChrome>
      {/* Moves between the five main pages play the app switch (retro edition). */}
      <AppSwitch />
      <Analytics />
      <RevealObserver />
      <PointerEffects />
      <ParallaxLayers />
    </>
  );
}
