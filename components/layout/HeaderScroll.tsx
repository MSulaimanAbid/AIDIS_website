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
