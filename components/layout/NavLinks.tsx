"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type MouseEvent,
} from "react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import type { NavItem } from "@/lib/site";

type Props = {
  items: readonly NavItem[];
  layout: "bar" | "stack";
  /** Called on click; it may call preventDefault() to take over the navigation. */
  onNavigate?: (event: MouseEvent<HTMLAnchorElement>) => void;
};

const linkClasses = {
  // The lit link (current page, or the one under the pointer/focus) is white; the rest are 70%.
  // aria-current marks the page too, so colour and the pill are never the only cue.
  bar: "relative z-10 inline-flex min-h-11 items-center rounded-full px-4 text-[0.9375rem] font-medium text-white/70 transition-colors duration-200 hover:text-white aria-[current=page]:text-white data-[lit]:text-white forced-colors:aria-[current=page]:underline",
  // Phone menu: plain text rows, not buttons. The current page gets white text, a soft purple wash
  // and a short lavender bar at the left edge; hover and tap only tint the row.
  stack:
    "relative flex min-h-14 items-center rounded-control px-4 font-display text-2xl font-medium text-white/70 transition-[color,background-color] duration-200 before:absolute before:top-1/2 before:left-0 before:h-0 before:w-[3px] before:-translate-y-1/2 before:rounded-full before:bg-lavender before:transition-[height] before:duration-300 hover:bg-white/[0.04] hover:text-white active:bg-primary/15 aria-[current=page]:bg-[linear-gradient(90deg,rgb(107_53_168/0.3),rgb(107_53_168/0)_85%)] aria-[current=page]:text-white aria-[current=page]:before:h-6 forced-colors:aria-[current=page]:underline",
};

function isCurrent(pathname: string | null, href: string) {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Navigation list that marks the current section with aria-current (reads the route). */
export function NavLinks({ items, layout, onNavigate }: Props) {
  const pathname = usePathname();
  if (layout === "bar") return <BarNav items={items} pathname={pathname} />;
  return <NavList items={items} layout={layout} onNavigate={onNavigate} pathname={pathname} />;
}

/** Static variant: used as the Suspense fallback while the route is not yet known. */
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

type PillBox = { left: number; right: number; dir: -1 | 0 | 1 };

/**
 * Desktop nav with one sliding pill (globals.css .nav-pill). The pill sits behind the current
 * page's link, slides toward a hovered or focused link and returns when the pointer or focus
 * leaves. The header lives in the shared layout, so the pill is not remounted on navigation: it
 * glides from the old page's link to the new one. Its leading edge moves first and the trailing
 * edge follows, so it stretches in flight and settles without overshoot (no bounce). Reduced motion:
 * it jumps (globals.css).
 */
function BarNav({ items, pathname }: { items: readonly NavItem[]; pathname: string | null }) {
  const listRef = useRef<HTMLUListElement>(null);
  const linkRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const activeIndex = items.findIndex((item) => isCurrent(pathname, item.href));
  const [hovered, setHovered] = useState<number | null>(null);
  const target = hovered ?? activeIndex;
  const [box, setBox] = useState<PillBox | null>(null);

  const measure = useCallback(
    (animate: boolean) => {
      const list = listRef.current;
      const link = target >= 0 ? linkRefs.current[target] : null;
      if (!list || !link) return;
      const left = link.offsetLeft;
      const right = list.clientWidth - left - link.offsetWidth;
      setBox((prev) => {
        if (prev && prev.left === left && prev.right === right) return prev;
        const dir = animate && prev ? (Math.sign(left - prev.left) as PillBox["dir"]) : 0;
        return { left, right, dir };
      });
    },
    [target],
  );

  useLayoutEffect(() => measure(true), [measure]);

  // Re-measure without animating when fonts load or the bar resizes.
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const ro = new ResizeObserver(() => measure(false));
    ro.observe(list);
    return () => ro.disconnect();
  }, [measure]);

  const onBlur = (e: FocusEvent<HTMLUListElement>) => {
    if (!listRef.current?.contains(e.relatedTarget as Node | null)) setHovered(null);
  };

  // Leading edge 340ms, trailing edge 480ms: the pill stretches toward the target, then catches up.
  const fast = "340ms cubic-bezier(0.22, 1, 0.36, 1)";
  const slow = "480ms cubic-bezier(0.22, 1, 0.36, 1)";
  const transition =
    box?.dir === 1
      ? `right ${fast}, left ${slow}, opacity 200ms ease`
      : box?.dir === -1
        ? `left ${fast}, right ${slow}, opacity 200ms ease`
        : "opacity 200ms ease";

  return (
    <ul
      ref={listRef}
      className="relative flex items-center gap-1"
      onPointerLeave={() => setHovered(null)}
      onBlur={onBlur}
    >
      {box && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 rounded-full nav-pill"
          style={{ left: box.left, right: box.right, opacity: target >= 0 ? 1 : 0, transition }}
        />
      )}
      {items.map((item, i) => {
        const current = i === activeIndex;
        return (
          <li key={item.href}>
            <Link
              ref={(el) => {
                linkRefs.current[i] = el;
              }}
              href={item.href}
              aria-current={current ? "page" : undefined}
              data-lit={i === target ? "" : undefined}
              onPointerEnter={() => setHovered(i)}
              onFocus={() => setHovered(i)}
              className={cn(
                linkClasses.bar,
                // Until the pill is measured (first paint), the current link carries it itself.
                !box && current && "nav-pill",
              )}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
