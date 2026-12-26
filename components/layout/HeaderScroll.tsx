/**
 * @file Adds the scroll behaviour to the site header (frosted bar and hide-on-scroll on phones).
 *
 * Why it exists: the header itself is a server component, so this small client component holds
 * the scroll listener and sets data attributes on the header that CSS then styles.
 */
"use client";

import { useEffect } from "react";

/** Scroll distance (px) before the phone header may hide, and the movement that counts as a turn. */
const HIDE_AFTER = 96;
const TURN = 6;

/**
 * Header scroll state. At every width, `data-scrolled` fades in the frosted bar once the page is
 * away from the top (globals.css .site-header). On phones (below 768px) the header also hides while
 * the page scrolls down and slides back as soon as it scrolls up, so the menu is never more than a
 * small scroll away and the header never covers the content being read; it also reappears when
 * anything in it takes keyboard focus. From 768px `data-hidden` is ignored (its styles live in a
 * below-768px query).
 *
 * Input: none (no props).
 * Output: null (renders nothing; it only updates attributes on the header element).
 *
 * Why: keeps the reading area clear on small screens while the menu stays easy to reach.
 */
export function HeaderScroll() {
  useEffect(() => {
    const header = document.querySelector<HTMLElement>("[data-site-header]");
    if (!header) return;
    let lastY = window.scrollY;
    let frame = 0;

    /**
     * Reads the scroll position and updates the header attributes.
     *
     * Input: none.
     * Output: nothing.
     *
     * Why: decides whether the header is scrolled, hidden or shown, at most once per frame.
     */
    const update = () => {
      frame = 0;
      // Clamp at 0 so iOS overscroll bounce (negative scrollY) counts as the top.
      const y = Math.max(0, window.scrollY);
      header.toggleAttribute("data-scrolled", y > 8);
      // Near the top: always show. Further down: hide on a downward move, show on an upward one.
      if (y <= HIDE_AFTER) header.removeAttribute("data-hidden");
      else if (y > lastY + TURN) header.setAttribute("data-hidden", "");
      else if (y < lastY - TURN) header.removeAttribute("data-hidden");
      // Only move the reference point after a real move, so tiny jitters do not flip the state.
      if (Math.abs(y - lastY) > TURN || y <= HIDE_AFTER) lastY = y;
    };
    /**
     * Scroll handler. Input: none. Output: nothing.
     * Why: batches scroll events into one update per animation frame.
     */
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    /**
     * Shows the header. Input: none. Output: nothing.
     * Why: a hidden header must come back when a keyboard user tabs into it.
     */
    const reveal = () => header.removeAttribute("data-hidden");

    // Set the right state for the starting position (e.g. a reload halfway down the page).
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    header.addEventListener("focusin", reveal);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      header.removeEventListener("focusin", reveal);
    };
  }, []);
  return null;
}
