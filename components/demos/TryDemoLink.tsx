"use client";

import type { ReactNode } from "react";
import { textLinkClasses, type ButtonVariant } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { OPEN_ORDER_REVIEW_EVENT } from "./OrderReview";

/**
 * "Try the demo": a standalone lavender text link (44px hit area) beside the page's primary
 * button. A plain in-page link that works without JavaScript; with JavaScript it also opens both
 * review rows and moves focus to the demo heading (roadmap §8.2).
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
        e.preventDefault();
        window.dispatchEvent(new Event(OPEN_ORDER_REVIEW_EVENT));
      }}
    >
      {children}
    </a>
  );
}
