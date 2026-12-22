"use client";

import type { ReactNode } from "react";
import { buttonClasses, type ButtonVariant } from "@/components/ui/Button";
import { OPEN_ORDER_REVIEW_EVENT } from "./OrderReview";

/**
 * "Try the demo": a plain in-page link (works without JavaScript); with JavaScript it also opens
 * both review rows and moves focus to the demo heading (roadmap §8.2).
 */
export function TryDemoLink({
  variant = "secondary-on-deep",
  children = "Try the demo",
}: {
  variant?: ButtonVariant;
  children?: ReactNode;
}) {
  return (
    <a
      href="#order-review-title"
      className={buttonClasses(variant, "lg")}
      onClick={(e) => {
        e.preventDefault();
        window.dispatchEvent(new Event(OPEN_ORDER_REVIEW_EVENT));
      }}
    >
      {children}
    </a>
  );
}
