import { Suspense } from "react";
import { primaryAction, primaryNav } from "@/lib/site";
import { HeaderScroll } from "./HeaderScroll";
import { Logo } from "./Logo";
import { MobileMenu } from "./MobileMenu";
import { HeaderCta, HeaderCtaStatic, NavLinks, NavList } from "./NavLinks";

/**
 * Header (64px, fixed): logo left; from 768px Home / About / Services / Work inline in the centre,
 * the current page marked with the lavender bar, and the contact action right. Below 768px a menu
 * button opens the full-screen menu. Transparent at the top of the page, frosted once it scrolls;
 * on phones it also hides while the page scrolls down (HeaderScroll, globals.css .site-header).
 */
export function Header() {
  return (
    <header data-site-header className="site-header fixed inset-x-0 top-0 z-40">
      <HeaderScroll />
      <div className="container-site flex h-16 items-center justify-between gap-6 text-ink md:grid md:grid-cols-[1fr_auto_1fr]">
        <Logo preload showDescriptor={false} />

        <nav aria-label="Main" className="hidden [view-transition-name:site-nav] md:block">
          <Suspense fallback={<NavList items={primaryNav} layout="bar" />}>
            <NavLinks items={primaryNav} layout="bar" />
          </Suspense>
        </nav>

        <div className="flex justify-end">
          {/* Visibility lives on a wrapper: the link's own `inline-flex` would override `hidden`. */}
          <div className="hidden md:block">
            <Suspense fallback={<HeaderCtaStatic item={primaryAction} />}>
              <HeaderCta item={primaryAction} />
            </Suspense>
          </div>
          <div className="md:hidden">
            <MobileMenu />
          </div>
        </div>
      </div>
    </header>
  );
}
