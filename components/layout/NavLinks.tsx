"use client";

import Link from "next/link";
import type { MouseEvent } from "react";
import { usePathname } from "next/navigation";
import { buttonClasses } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import type { NavItem } from "@/lib/site";

type Props = {
  items: readonly NavItem[];
  layout: "bar" | "stack";
  /** Called on click; it may call preventDefault() to take over the navigation. */
  onNavigate?: (event: MouseEvent<HTMLAnchorElement>) => void;
};

/*
 * The current page is marked with aria-current and the marker bar (the site's signature): under
 * the label in the header bar, at the left edge in the phone menu. Colour is never the only cue.
 */
const linkClasses = {
  bar:
    "relative inline-flex min-h-11 items-center px-3 text-[0.9375rem] leading-6 font-medium text-muted transition-colors duration-150 hover:text-ink aria-[current=page]:text-ink " +
    "before:absolute before:inset-x-3 before:bottom-2 before:h-0.5 before:rounded-full before:bg-lavender before:opacity-0 aria-[current=page]:before:opacity-100 forced-colors:before:bg-[Highlight]",
  stack:
    "relative flex min-h-14 items-center pl-4 font-display text-2xl leading-8 font-medium text-muted transition-colors duration-150 hover:text-ink aria-[current=page]:text-ink " +
    "before:absolute before:top-1/2 before:left-0 before:h-6 before:w-0.5 before:-translate-y-1/2 before:rounded-full before:bg-lavender before:opacity-0 aria-[current=page]:before:opacity-100 forced-colors:before:bg-[Highlight]",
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

// The current-page state is a variant, so it always outranks the secondary button's own border.
const ctaClasses = () => buttonClasses("secondary", "sm", "aria-[current=page]:border-lavender/60");

/**
 * The header's contact action, in the secondary style so the page's own primary button is the only
 * purple fill on the first screen. On /contact it shows as the current page. Magnetic on a fine
 * pointer (PointerEffects).
 */
export function HeaderCta({ item }: { item: NavItem }) {
  const current = usePathname() === item.href;
  return (
    <Link
      href={item.href}
      aria-current={current ? "page" : undefined}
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
    <Link href={item.href} className={ctaClasses()} data-magnetic>
      {item.label}
    </Link>
  );
}
