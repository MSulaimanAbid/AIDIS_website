"use client";

import Link from "next/link";
import type { MouseEvent } from "react";
import { usePathname } from "next/navigation";
import { buttonClasses } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { routeTransitionTypes } from "@/lib/journey";
import type { NavItem } from "@/lib/site";

type Props = {
  items: readonly NavItem[];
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

function isCurrent(pathname: string | null, href: string) {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Navigation list that marks the current section (reads the route). */
export function NavLinks({ items, layout, onNavigate }: Props) {
  const pathname = usePathname();
  return <NavList items={items} layout={layout} onNavigate={onNavigate} pathname={pathname} />;
}

/** Static variant: also the Suspense fallback while the route is not yet known. */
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

/** Static variant of HeaderCta for the Suspense fallback. */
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
