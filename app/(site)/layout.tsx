import type { ReactNode } from "react";
import { Analytics } from "@/components/analytics/Analytics";
import { IntroOverlay } from "@/components/intro/IntroOverlay";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { ParallaxLayers } from "@/components/motion/ParallaxLayers";
import { PointerEffects } from "@/components/motion/PointerEffects";
import { RevealObserver } from "@/components/motion/RevealObserver";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {/* First in the body so it covers the page from the first paint (homepage, first load only). */}
      <IntroOverlay />
      <SiteChrome>{children}</SiteChrome>
      <Analytics />
      <RevealObserver />
      <PointerEffects />
      <ParallaxLayers />
    </>
  );
}
