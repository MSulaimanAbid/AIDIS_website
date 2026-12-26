/**
 * @file The full-screen phone and tablet menu (below 1024px).
 *
 * What it does: a Menu button opens a native <dialog> with the main links, the
 * "Start a project" action and the contact email, and plays an exit animation before closing.
 *
 * Why it exists: the header bar has no room for the links on small screens; the dialog gives a
 * focus trap, Escape support and an inert page for free.
 */
"use client";

import { Suspense, useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { useRouter } from "next/navigation";
import { ButtonLink } from "@/components/ui/Button";
import { EmailText } from "@/components/ui/EmailText";
import { Icon } from "@/components/ui/Icon";
import { startAppSwitch } from "@/components/motion/AppSwitch";
import { routeTransitionTypes } from "@/lib/journey";
import { primaryAction, primaryNav, site, type NavItem } from "@/lib/site";
import { Logo } from "./Logo";
import { NavLinks, NavList } from "./NavLinks";

/** The same four items as the header bar; the inquiry page is the menu's "Start a project" action. */
const menuItems: readonly NavItem[] = primaryNav;

/** Length of the closing animation (globals.css `#mobile-menu[data-closing]`). */
const CLOSE_MS = 300;

// Icon-only, 44×44 cream pixel square (concept video): the accessible name comes from aria-label.
const buttonClass =
  "btn-px inline-flex size-11 items-center justify-center border-2 border-outline bg-cream text-cream-ink hover:bg-white";

/**
 * Three lines that turn into an X (globals.css `.menu-icon`) when an ancestor carries
 * `data-state="open"`. Decorative; the button's aria-label names the action.
 *
 * Input: none.
 * Output: a <span> with three empty bars, hidden from assistive technology.
 *
 * Why: the same icon is used on the open and close buttons so the change looks continuous.
 */
function MenuIcon() {
  return (
    <span aria-hidden="true" className="menu-icon">
      <span />
      <span />
      <span />
    </span>
  );
}

/**
 * Mobile menu as a modal dialog (roadmap §6): native <dialog>.showModal() gives a focus trap,
 * an inert page behind it and Escape support; the page does not scroll while it is open
 * (globals.css). Shown below 1024px. It is a full-screen flat sheet that slides in from the right over a dimmed page; links
 * and the contact action follow one after another. Closing — Close, Escape or any link — plays the
 * exit first (links fade, panel slides back, backdrop clears) and only then closes the dialog, so it
 * never vanishes mid-animation; focus then returns to the Menu button. A link navigates only once
 * the menu has closed, so the exit and the page transition never run together (overlapping them
 * crashed WebKit). With reduced motion it opens and closes at once.
 *
 * Input: none (no props).
 * Output: the Menu button and the (initially closed) menu dialog.
 *
 * Why: gives small screens the full navigation without crowding the header.
 */
export function MobileMenu() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const timer = useRef<number | undefined>(undefined);
  /** Runs once the dialog has closed (a link's navigation). */
  const afterClose = useRef<(() => void) | undefined>(undefined);
  /** When the menu opened: the X sits where the menu button was, so a quick double tap on the
   * menu button would otherwise land on the X and close the menu at once. Input timestamps, not
   * handler time: on a busy phone the first tap's handler can run late, which would make two quick
   * taps look far apart. */
  const openedAt = useRef(0);
  const router = useRouter();
  const [open, setOpen] = useState(false);

  // On unmount, cancel a pending close so it cannot run on a removed dialog.
  useEffect(() => () => window.clearTimeout(timer.current), []);

  /**
   * Opens the menu.
   *
   * Input: `event`, the click (only its timeStamp is used).
   * Output: nothing.
   *
   * Why: opens the dialog as a modal, cancels any half-finished close and records the open time
   * for the double-tap guard.
   */
  const show = (event: { timeStamp: number }) => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    window.clearTimeout(timer.current);
    dialog.removeAttribute("data-closing");
    dialog.showModal();
    openedAt.current = event.timeStamp;
    setOpen(true);
  };

  /**
   * Closes the menu, playing the exit animation first.
   *
   * Input: `after`, optional callback to run once the dialog has fully closed.
   * Output: nothing.
   *
   * Why: the dialog must stay open until the exit animation ends, and navigation must wait until
   * then too (see the WebKit note above).
   */
  const closeMenu = useCallback((after?: () => void) => {
    const dialog = dialogRef.current;
    // Already closed: just run the follow-up straight away.
    if (!dialog?.open) {
      after?.();
      return;
    }
    if (after) afterClose.current = after;
    // A close is already playing; the callback above will still run when it ends.
    if (dialog.hasAttribute("data-closing")) return;
    setOpen(false);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      dialog.close();
      return;
    }
    // data-closing starts the CSS exit; close the dialog when it has finished.
    dialog.setAttribute("data-closing", "");
    timer.current = window.setTimeout(() => dialog.close(), CLOSE_MS);
  }, []);
  /** Closes with no follow-up (Escape, backdrop tap). Input: none. Output: nothing. */
  const close = useCallback(() => closeMenu(), [closeMenu]);
  /**
   * Close button handler.
   *
   * Input: `event`, the click (only its timeStamp is used).
   * Output: nothing.
   *
   * Why: ignores a tap that arrives within 600ms of opening, which is the second half of a
   * double tap on the Menu button.
   */
  const closeFromButton = useCallback(
    (event: { timeStamp: number }) => {
      if (event.timeStamp - openedAt.current < 600) return; // second tap of a double tap
      closeMenu();
    },
    [closeMenu],
  );

  /**
   * Menu links: close first, then navigate (new-tab clicks and the like are left alone).
   *
   * Input: `event`, the link click.
   * Output: nothing.
   *
   * Why: takes over the link's navigation so it starts only after the menu has closed, using the
   * app-switch transition when one applies and a normal router push otherwise.
   */
  const navigateAfterClose = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      // Middle clicks and modifier clicks (new tab, new window) keep the browser's default.
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      const href = event.currentTarget.getAttribute("href");
      if (!href) return;
      event.preventDefault();
      closeMenu(() => {
        const from = window.location.pathname;
        // Skip navigation to the page already open; otherwise try the app-switch transition and
        // fall back to a normal push if it did not start.
        if (href !== from + window.location.search && !startAppSwitch(href)) {
          router.push(href, { transitionTypes: routeTransitionTypes(from, href) });
        }
      });
    },
    [closeMenu, router],
  );

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={show}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label="Open menu"
        data-state={open ? "open" : "closed"}
        className={buttonClass}
      >
        <MenuIcon />
      </button>

      <dialog
        ref={dialogRef}
        id="mobile-menu"
        aria-labelledby="mobile-menu-title"
        onCancel={(e) => {
          // Escape: play the exit animation instead of closing at once.
          e.preventDefault();
          close();
        }}
        onClose={() => {
          // The dialog has really closed: reset state, return focus to the Menu button, then
          // run any queued follow-up (a link's navigation).
          window.clearTimeout(timer.current);
          dialogRef.current?.removeAttribute("data-closing");
          setOpen(false);
          triggerRef.current?.focus();
          const next = afterClose.current;
          afterClose.current = undefined;
          next?.();
        }}
        onClick={(e) => {
          // A tap on the backdrop (the dialog element itself, outside the panel) closes it.
          if (e.target === e.currentTarget) close();
        }}
        className="text-ink [--focus-gap:var(--color-surface)]"
      >
        <div className="menu-panel">
          <h2
            // Hidden title that names the dialog for screen readers.
            id="mobile-menu-title"
            className="sr-only"
          >
            {site.name} menu
          </h2>
          <div data-menu-top className="flex h-16 shrink-0 items-center justify-between gap-4">
            {/* Following the logo home also closes the menu. */}
            <Logo showDescriptor={false} onNavigate={navigateAfterClose} />
            <button
              type="button"
              onClick={closeFromButton}
              aria-label="Close menu"
              data-state={open ? "open" : "closed"}
              className={buttonClass}
            >
              <MenuIcon />
            </button>
          </div>

          <nav aria-label="Main" className="mt-8 w-full max-w-md">
            <Suspense
              fallback={
                <NavList items={menuItems} layout="stack" onNavigate={navigateAfterClose} />
              }
            >
              <NavLinks items={menuItems} layout="stack" onNavigate={navigateAfterClose} />
            </Suspense>
          </nav>

          <ButtonLink
            href={primaryAction.href}
            variant="primary"
            size="lg"
            onClick={navigateAfterClose}
            data-menu-cta
            className="mt-8 mb-8 w-full max-w-md"
          >
            {primaryAction.label}
          </ButtonLink>

          <div
            // Footer of the menu: email link and tagline, pushed to the bottom by mt-auto.

            data-menu-foot
            className="mt-auto flex flex-col gap-1 border-t-2 border-rule pt-6 text-small text-muted"
          >
            <a
              href={`mailto:${site.email}`}
              className="inline-flex min-h-11 items-center gap-2 self-start [overflow-wrap:anywhere] text-ink transition-colors duration-150 hover:text-lavender"
            >
              <Icon name="mail" className="size-4.5 shrink-0 text-muted" />
              <span>
                <EmailText email={site.email} />
              </span>
            </a>
            <p className="pixel text-pixel text-lavender">{site.tagline}</p>
          </div>
        </div>
      </dialog>
    </>
  );
}
