/**
 * @file Shared "something went wrong" panel used by the error boundaries.
 *
 * Why it exists: every error.tsx shows the same friendly message, retry button and home link,
 * so the layout lives here once instead of being copied into each boundary.
 */
"use client";

import { useEffect, useRef } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Eyebrow } from "@/components/ui/Section";
import { site } from "@/lib/site";
import { EmailText } from "@/components/ui/EmailText";
import { cn } from "@/lib/cn";

/**
 * Shared body for error boundaries. Shows no internal details: server errors arrive with only a
 * digest, which is displayed (Space Mono) so staff can match it to server logs. `className` adjusts
 * the spacing for the surrounding chrome (the public pages clear their fixed header).
 *
 * Input: `error`, the caught error; `retry`, re-renders the failed segment; `homeHref` and
 * `homeLabel`, the escape link; `className`, optional extra spacing classes.
 * Output: the error message, an optional error reference, a "Try again" button and a home link.
 *
 * Why: visitors get a calm explanation and two ways forward, and staff get a reference to look up.
 */
export function ErrorPanel({
  error,
  retry,
  homeHref,
  homeLabel,
  className,
}: {
  error: unknown;
  retry: () => void;
  homeHref: string;
  homeLabel: string;
  className?: string;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  // Next.js adds a `digest` to server errors; read it only when the error really is an Error.
  const digest = error instanceof Error ? (error as Error & { digest?: string }).digest : undefined;

  useEffect(() => {
    heading.current?.focus(); // announce the change for keyboard and screen-reader users
  }, []);

  return (
    <div className={cn("container-site py-16 md:py-20 lg:py-24", className)}>
      <div className="flex flex-col items-start gap-6">
        <Eyebrow>Something went wrong</Eyebrow>
        <h1
          // tabIndex -1 lets the effect above move focus here without adding a tab stop.
          ref={heading}
          tabIndex={-1}
          className="text-h1 text-ink focus:outline-none"
        >
          This page couldn’t load
        </h1>
        <div className="flex flex-col gap-2">
          <p className="measure text-lead text-muted">
            It’s a problem on our side, not something you did. Please try again. If it keeps
            happening, email <EmailText email={site.email} />.
          </p>
          {
            // Only server errors carry a digest; client errors show no reference.
            digest && <p className="font-mono text-meta text-faint">Error reference: {digest}</p>
          }
        </div>
        <div className="flex w-full flex-col items-start gap-3 pt-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
          <Button size="lg" onClick={() => retry()}>
            Try again
          </Button>
          <ButtonLink href={homeHref} variant="secondary" size="lg">
            {homeLabel}
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
