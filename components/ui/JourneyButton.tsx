/**
 * @file The hero action button that knows where it is going.
 *
 * What it does: renders an in-page anchor, an email link or a page link with
 * the right arrow and, for page links, the page-transition types.
 *
 * Why it exists: hero buttons guide the visitor through the site; each kind of
 * destination needs slightly different markup and behaviour.
 */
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
 *
 * Input: `from` (current path), `href` (destination), optional `variant`
 * (default "primary"), `magnetic` (pointer-follow effect) and `children` (the label).
 * Output: an `<a>` or a `ButtonLink`, always at the large size.
 *
 * Why: the arrow direction tells visitors whether they will scroll or leave
 * the page, and page links get the matching transition animation.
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
  // In-page anchor: a plain <a> lets the browser scroll; the arrow is rotated to point down.
  // `magnetic || undefined` leaves the data attribute off entirely when false.
  if (isSamePageHref(href)) {
    return (
      <a href={href} className={buttonClasses(variant, "lg")} data-magnetic={magnetic || undefined}>
        {children}
        <PixelArrow className="rotate-90" />
      </a>
    );
  }
  // Email link: a plain <a>, since there is no page to transition to.
  if (href.startsWith("mailto:")) {
    return (
      <a href={href} className={buttonClasses(variant, "lg")} data-magnetic={magnetic || undefined}>
        {children}
        <PixelArrow />
      </a>
    );
  }
  // Another page: a Next.js link carrying the transition types for this from → to pair.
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
