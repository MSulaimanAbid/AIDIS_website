import type { ReactNode } from "react";
import { ButtonLink, PixelArrow, buttonClasses, type ButtonVariant } from "@/components/ui/Button";
import { isSamePageHref, routeTransitionTypes } from "@/lib/journey";

/**
 * A hero action that either scrolls within the page or moves to the next page (lib/journey.ts).
 *
 * - `#section`: a plain anchor, so the browser scrolls smoothly to the section (offset below the
 *   header by `scroll-padding-top`), with no reload and no page transition. A ▾ marks it.
 * - `mailto:`: a plain anchor that opens the visitor's email app. A ▸ marks it.
 * - a route: a Next.js link tagged with the transition types for `from` → `href`, read by the
 *   shared page transition. A ▸ marks it.
 */
export function JourneyButton({
  from,
  href,
  variant = "primary",
  magnetic,
  children,
}: {
  /** The path of the page the button is on, e.g. "/about". */
  from: string;
  href: string;
  variant?: ButtonVariant;
  magnetic?: boolean;
  children: ReactNode;
}) {
  if (isSamePageHref(href)) {
    return (
      <a href={href} className={buttonClasses(variant, "lg")} data-magnetic={magnetic || undefined}>
        {children}
        <PixelArrow className="rotate-90" />
      </a>
    );
  }
  if (href.startsWith("mailto:")) {
    return (
      <a href={href} className={buttonClasses(variant, "lg")} data-magnetic={magnetic || undefined}>
        {children}
        <PixelArrow />
      </a>
    );
  }
  return (
    <ButtonLink
      href={href}
      variant={variant}
      size="lg"
      arrow
      transitionTypes={routeTransitionTypes(from, href)}
      data-magnetic={magnetic || undefined}
    >
      {children}
    </ButtonLink>
  );
}
