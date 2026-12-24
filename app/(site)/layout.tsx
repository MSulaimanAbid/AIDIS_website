import type { ReactNode } from "react";
import { Analytics } from "@/components/analytics/Analytics";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { ParallaxLayers } from "@/components/motion/ParallaxLayers";
import { PointerEffects } from "@/components/motion/PointerEffects";
import { RevealObserver } from "@/components/motion/RevealObserver";

/*
 * Public pages. The homepage opening animation (components/intro/IntroOverlay) is no longer
 * mounted since the Dec 2026 redesign; its files are kept as a backup.
 */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteChrome>{children}</SiteChrome>
      <Analytics />
      <RevealObserver />
      <PointerEffects />
      <ParallaxLayers />
    </>
  );
}
