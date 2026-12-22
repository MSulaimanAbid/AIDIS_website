"use client";

import { useEffect, useRef } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Eyebrow } from "@/components/ui/Section";
import { site } from "@/lib/site";
import { EmailText } from "@/components/ui/EmailText";

/**
 * Shared body for error boundaries. Shows no internal details: server errors arrive with only a
 * digest, which is displayed so staff can match it to server logs.
 */
export function ErrorPanel({
  error,
  retry,
  homeHref,
  homeLabel,
}: {
  error: unknown;
  retry: () => void;
  homeHref: string;
  homeLabel: string;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const digest = error instanceof Error ? (error as Error & { digest?: string }).digest : undefined;

  useEffect(() => {
    heading.current?.focus(); // announce the change for keyboard and screen-reader users
  }, []);

  return (
    <div className="container-site py-20 md:py-28">
      <Eyebrow>Something went wrong</Eyebrow>
      <h1
        ref={heading}
        tabIndex={-1}
        className="mt-4 text-title-sm font-bold tracking-tight text-white focus:outline-none md:text-title"
      >
        This page couldn’t load
      </h1>
      <p className="mt-4 measure text-muted">
        It’s a problem on our side, not something you did. Please try again. If it keeps happening,
        email <EmailText email={site.email} />.
      </p>
      {digest && <p className="mt-2 text-sm leading-5 text-muted">Error reference: {digest}</p>}
      <div className="mt-8 flex flex-wrap gap-4">
        <Button onClick={() => retry()}>Try again</Button>
        <ButtonLink href={homeHref} variant="secondary">
          {homeLabel}
        </ButtonLink>
      </div>
    </div>
  );
}
