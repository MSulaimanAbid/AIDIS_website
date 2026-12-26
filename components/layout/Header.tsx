/**
 * @file The fixed site header shown on every public page.
 *
 * What it does: lays out the logo, the main navigation, the "Start a project" button and the
 * mobile menu, and mounts HeaderScroll for the scroll behaviour.
 *
 * Why it exists: one place for the top bar so every page gets the same navigation.
 */
import { Suspense } from "react";
import { primaryAction, primaryNav } from "@/lib/site";
import { HeaderScroll } from "./HeaderScroll";
import { Logo } from "./Logo";
import { MobileMenu } from "./MobileMenu";
import { HeaderCta, HeaderCtaStatic, NavLinks, NavList } from "./NavLinks";

/**
 * Header (64px, fixed; concept video): a solid deep-purple bar with a purple bottom rule. Logo left
 * (the opening animation lands its logo here); from 1024px Home / About / Services / Work in pixel
 * capitals in the centre and the cream "Start a project" plate (to the inquiry page) right. Below 1024px a menu
 * button opens the full-screen menu; on phones the bar also hides while the page scrolls down.
 *
 * Input: none (no props).
 * Output: the <header> element.
 *
 * Why: the header is the main way to move around the site, so it stays fixed at the top.
 */
export function Header() {
  return (
    <header data-site-header className="site-header fixed inset-x-0 top-0 z-40">
      <HeaderScroll
      // Renders nothing; only adds the scroll and hide behaviour to this header.
      />
      <div className="container-site flex h-16 items-center justify-between gap-6 text-ink lg:grid lg:grid-cols-[1fr_auto_1fr]">
        <Logo
          // introTarget marks this logo as the landing spot for the opening animation.
          preload
          showDescriptor={false}
          introTarget
        />

        <nav
          // The view-transition name keeps the nav still while pages change.
          aria-label="Main"
          className="hidden [view-transition-name:site-nav] lg:block"
        >
          <Suspense
            // NavLinks reads the route, which may not be known yet; the fallback shows the same
            // links without the current-page mark so the bar is never empty.
            fallback={<NavList items={primaryNav} layout="bar" />}
          >
            <NavLinks items={primaryNav} layout="bar" />
          </Suspense>
        </nav>

        <div className="flex justify-end">
          {/* Visibility lives on a wrapper: the link's own `inline-flex` would override `hidden`. */}
          <div className="hidden lg:block">
            <Suspense fallback={<HeaderCtaStatic item={primaryAction} />}>
              <HeaderCta item={primaryAction} />
            </Suspense>
          </div>
          <div
            // Below 1024px the menu button replaces the nav and the call to action.
            className="lg:hidden"
          >
            <MobileMenu />
          </div>
        </div>
      </div>
    </header>
  );
}
