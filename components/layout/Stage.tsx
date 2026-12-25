import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * First screen of every public page (unslop redesign, Dec 2026). As tall as its content: no forced
 * full-height screen. The fixed 64px header overlays its top, so the top padding leaves 32px between
 * the header and the headline on phones, 64px on tablets and 128px from 1024px (tightened on 24 Dec
 * 2026 so every page's first screen fits without scrolling). The bottom follows
 * the section rhythm, and the next section drops its top padding (globals.css [data-rhythm]).
 */
export function Stage({
  labelledBy,
  tone,
  fullScreen = false,
  className,
  innerClassName,
  children,
}: {
  /** id of the page's h1. */
  labelledBy: string;
  /**
   * `deep`: a deep-purple band on the 24px screen grid with a pixel rule underneath (inner-page
   * headers, concept video). It keeps its bottom padding, and the next section keeps its top one.
   */
  tone?: "deep";
  /**
   * Full-screen first impression (Home, About, Services, Work): at least one screen tall, the
   * content centred in the space under the 64px header, with the shared padding (globals.css
   * .hero-screen). Other pages keep a content-height first screen.
   */
  fullScreen?: boolean;
  className?: string;
  innerClassName?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={labelledBy}
      data-rhythm
      data-tone={tone}
      className={cn(
        "relative text-ink",
        fullScreen ? "hero-screen" : "pt-24 md:pt-32 lg:pt-48",
        tone === "deep" && "screen-grid border-b-2 border-rule on-deep",
        className,
      )}
    >
      <div className={cn("container-site", innerClassName)}>{children}</div>
    </section>
  );
}
