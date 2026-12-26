import type { ReactNode } from "react";
import { Analytics } from "@/components/analytics/Analytics";
import { IntroOverlay } from "@/components/intro/IntroOverlay";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { AppSwitch } from "@/components/motion/AppSwitch";
import { ParallaxLayers } from "@/components/motion/ParallaxLayers";
import { PointerEffects } from "@/components/motion/PointerEffects";
import { RevealObserver } from "@/components/motion/RevealObserver";

/*
 * Public pages. The opening animation is mounted on every public page but only plays where the
 * head script allows it (the homepage, once per tab; components/intro/intro-boot.ts).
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
