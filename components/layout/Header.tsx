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
 */
export function Header() {
  return (
    <header data-site-header className="site-header fixed inset-x-0 top-0 z-40">
      <HeaderScroll />
      <div className="container-site flex h-16 items-center justify-between gap-6 text-ink lg:grid lg:grid-cols-[1fr_auto_1fr]">
        <Logo preload showDescriptor={false} introTarget />

        <nav aria-label="Main" className="hidden [view-transition-name:site-nav] lg:block">
          <Suspense fallback={<NavList items={primaryNav} layout="bar" />}>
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
          <div className="lg:hidden">
            <MobileMenu />
          </div>
        </div>
      </div>
    </header>
  );
}
