/**
 * @file The "Try the demo" link that jumps to and opens the order review demo.
 *
 * Why it exists: pages place it beside their primary button so visitors can reach the demo in
 * one click. It is a client component because it listens for clicks.
 */
"use client";

import type { ReactNode } from "react";
import { textLinkClasses, type ButtonVariant } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { OPEN_ORDER_REVIEW_EVENT } from "./OrderReview";

/**
 * "Try the demo": a standalone lavender text link (44px hit area) beside the page's primary
 * button.
 *
 * Input: `children` (link text, defaults to "Try the demo"), `className` (extra classes) and
 * `variant` (ignored, kept for older callers).
 * Output: an anchor pointing at #order-review-title.
 *
 * Why: a plain in-page link that works without JavaScript; with JavaScript it also switches the demo to
 * its "exceptions" view and moves focus to the demo heading (roadmap §8.2).
 */
export function TryDemoLink({
  children = "Try the demo",
  className,
}: {
  /** Accepted for older callers; the link always reads as a quiet text link. */
  variant?: ButtonVariant;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <a
      href="#order-review-title"
      className={cn(textLinkClasses(true), className)}
      onClick={(e) => {
        // Skip the plain jump; OrderReview listens for this event, switches to the orders that
        // need review, scrolls to itself and focuses its heading.
        e.preventDefault();
        window.dispatchEvent(new Event(OPEN_ORDER_REVIEW_EVENT));
      }}
    >
      {children}
    </a>
  );
}
