import { Suspense } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { primaryAction, primaryNav } from "@/lib/site";
import { HeaderScroll } from "./HeaderScroll";
import { Logo } from "./Logo";
import { MobileMenu } from "./MobileMenu";
import { NavLinks, NavList } from "./NavLinks";

/**
 * Compact header (64px): logo left, Home / About / Services / Work centred in a floating glass
 * capsule with a sliding pill on the current page (NavLinks), and the contact action right. The
 * bar is transparent over the first screen; the capsule has its own backdrop (globals.css .nav-glass).
 * From 1024px it stays fixed and gains a frosted bar once the page scrolls (globals.css .site-header). Below 1024px it is fixed too but hides while the page scrolls down and
 * slides back on scroll up, with a frosted backdrop once away from the top (HeaderScroll,
 * globals.css .site-header), so it never sits over the content being read.
 */
export function Header() {
  return (
    <header data-site-header className="site-header absolute inset-x-0 top-0 z-40 lg:fixed">
      <HeaderScroll />
      <div className="container-site flex h-16 items-center justify-between gap-6 text-white lg:grid lg:grid-cols-[1fr_auto_1fr]">
        <Logo preload introTarget showDescriptor={false} />

        <nav
          aria-label="Main"
          className="nav-glass hidden [view-transition-name:site-nav] lg:block"
          data-intro-reveal="1"
        >
          <Suspense fallback={<NavList items={primaryNav} layout="bar" />}>
            <NavLinks items={primaryNav} layout="bar" />
          </Suspense>
        </nav>

        <div className="flex justify-end" data-intro-reveal="2">
          {/* Visibility lives on a wrapper: the button's own `inline-flex` would override `hidden`. */}
          <div className="hidden lg:block">
            <ButtonLink href={primaryAction.href} variant="accent" size="sm" data-magnetic>
              {primaryAction.label}
            </ButtonLink>
          </div>
          <div className="lg:hidden">
            <MobileMenu />
          </div>
        </div>
      </div>
    </header>
  );
}
