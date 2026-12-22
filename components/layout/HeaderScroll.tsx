"use client";

import { useEffect } from "react";

/** Scroll distance (px) before the phone header may hide, and the movement that counts as a turn. */
const HIDE_AFTER = 96;
const TURN = 6;

/**
 * Phone and tablet header behaviour (below 1024px, mobile brief): the header hides while the page
 * scrolls down and slides back as soon as it scrolls up, so the menu is never more than a small
 * scroll away and the header never covers the content being read. Once away from the top it gets a
 * frosted backdrop (globals.css .site-header). It also reappears when anything in it takes
 * keyboard focus. From 1024px only `data-scrolled` is used: it fades in the desktop header's frosted
 * bar; `data-hidden` is ignored there (its styles live in a below-1024px query).
 */
export function HeaderScroll() {
  useEffect(() => {
    const header = document.querySelector<HTMLElement>("[data-site-header]");
    if (!header) return;
    let lastY = window.scrollY;
    let frame = 0;

    const update = () => {
      frame = 0;
      const y = Math.max(0, window.scrollY);
      header.toggleAttribute("data-scrolled", y > 8);
      if (y <= HIDE_AFTER) header.removeAttribute("data-hidden");
      else if (y > lastY + TURN) header.setAttribute("data-hidden", "");
      else if (y < lastY - TURN) header.removeAttribute("data-hidden");
      if (Math.abs(y - lastY) > TURN || y <= HIDE_AFTER) lastY = y;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const reveal = () => header.removeAttribute("data-hidden");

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
