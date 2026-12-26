/**
 * @file Navigation links for the header bar and the phone menu, plus the header's
 * "Start a project" button.
 *
 * What it does: renders the nav items, marks the current page with aria-current and gives each
 * link the right page-transition type.
 *
 * Why it exists: the header and the mobile menu share the same links and current-page logic;
 * only the look differs (`layout`).
 */
"use client";

import Link from "next/link";
import type { MouseEvent } from "react";
import { usePathname } from "next/navigation";
import { buttonClasses } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { routeTransitionTypes } from "@/lib/journey";
import type { NavItem } from "@/lib/site";

/** Props shared by NavLinks and NavList. */
type Props = {
  items: readonly NavItem[];
  /** "bar" for the header row, "stack" for the phone menu column. */
  layout: "bar" | "stack";
  /** Called on click; it may call preventDefault() to take over the navigation. */
  onNavigate?: (event: MouseEvent<HTMLAnchorElement>) => void;
};

/*
 * Pixel-capital links (concept video). Hover fills the link lavender like a selected menu item; the
 * current page carries aria-current and a 3px lavender bar under the label in the header, or a
 * square marker in the phone menu. Colour is never the only cue.
 */
const linkClasses = {
  bar:
    "pixel relative inline-flex min-h-11 items-center px-2.5 text-pixel text-cream transition-colors duration-100 hover:bg-lavender-fill hover:text-lavender-ink lg:px-3.5 " +
    "before:absolute before:inset-x-2.5 before:bottom-1 before:h-[3px] before:bg-lavender-fill before:opacity-0 aria-[current=page]:before:opacity-100 hover:before:opacity-0 lg:before:inset-x-3.5 forced-colors:before:bg-[Highlight]",
  stack:
    "relative flex min-h-14 items-center gap-4 font-display text-2xl leading-8 tracking-wide text-muted uppercase transition-colors duration-150 hover:text-ink aria-[current=page]:text-ink " +
    "before:size-3 before:shrink-0 before:border-2 before:border-lavender-fill aria-[current=page]:before:bg-lavender-fill forced-colors:before:border-[Highlight]",
};

/**
 * Decides whether a link points at the page (or section) being viewed.
 *
 * Input: `pathname`, the current path (or null when unknown); `href`, the link's target.
 * Output: true when the link should be marked as current.
 *
 * Why: "/" must match only the homepage, while other links also match the pages under them
 * (a link to /x stays current on /x/anything).
 */
function isCurrent(pathname: string | null, href: string) {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Navigation list that marks the current section (reads the route).
 *
 * Input: `items`, `layout` and `onNavigate` (see Props).
 * Output: a NavList with the current path filled in.
 *
 * Why: a thin wrapper so only this part needs the route; NavList itself can render without it.
 */
export function NavLinks({ items, layout, onNavigate }: Props) {
  const pathname = usePathname();
  return <NavList items={items} layout={layout} onNavigate={onNavigate} pathname={pathname} />;
}

/**
 * Static variant: also the Suspense fallback while the route is not yet known.
 *
 * Input: `items`, `layout`, `onNavigate` (see Props); `pathname`, the current path or null.
 * Output: a <ul> of links in the chosen layout.
 *
 * Why: renders the same links with or without the route, so the fallback looks identical.
 */
export function NavList({
  items,
  layout,
  onNavigate,
  pathname = null,
}: Props & { pathname?: string | null }) {
  return (
    <ul className={cn(layout === "bar" ? "flex items-center gap-1" : "flex flex-col gap-1")}>
      {items.map((item) => (
        <li key={item.href}>
          <Link
            // transitionTypes picks the page-transition style for this from→to pair.

            href={item.href}
            aria-current={isCurrent(pathname, item.href) ? "page" : undefined}
            transitionTypes={routeTransitionTypes(pathname, item.href)}
            onClick={onNavigate}
            className={linkClasses[layout]}
          >
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

// The cream "Start a project" plate from the concept video; on /contact it shows as current.
const ctaClasses = () => buttonClasses("cream", "sm", "aria-[current=page]:bg-lavender-fill");

/**
 * The header's contact action in the cream style, so the page's own lavender button stays the one
 * primary action on the first screen. Magnetic on a fine pointer (PointerEffects).
 *
 * Input: `item`, the nav item (label and href) for the action.
 * Output: a cream button-style link, marked current when on that page.
 *
 * Why: keeps the main call to action visible in the header on every page.
 */
export function HeaderCta({ item }: { item: NavItem }) {
  const pathname = usePathname();
  return (
    <Link
      href={item.href}
      aria-current={pathname === item.href ? "page" : undefined}
      transitionTypes={routeTransitionTypes(pathname, item.href)}
      className={ctaClasses()}
      data-magnetic
    >
      {item.label}
    </Link>
  );
}

/**
 * Static variant of HeaderCta for the Suspense fallback.
 *
 * Input: `item`, the nav item for the action.
 * Output: the same link without the current-page mark (the route is not known yet).
 *
 * Why: the header shows the button even before the route is available.
 */
export function HeaderCtaStatic({ item }: { item: NavItem }) {
  return (
    <Link
      href={item.href}
      transitionTypes={routeTransitionTypes(null, item.href)}
      className={ctaClasses()}
      data-magnetic
    >
      {item.label}
    </Link>
  );
}
