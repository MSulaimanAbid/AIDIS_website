import Image from "next/image";
import Link from "next/link";
import type { MouseEvent } from "react";
import { cn } from "@/lib/cn";
import { site } from "@/lib/site";
import mark from "@/public/brand/aidis-mark-white.png";

/**
 * Official AIDIS mark, transparent version: public/brand/aidis-mark-white.png is the supplied logo
 * with its flat deep-purple background made transparent and the padding trimmed — same shape and
 * proportions, nothing redrawn or recoloured. White, so it is for dark surfaces only.
 */
export function LogoMark({
  className,
  preload = false,
  introTarget = false,
}: {
  className?: string;
  preload?: boolean;
  /** Where the homepage opening animation lands its mark (the header logo). */
  introTarget?: boolean;
}) {
  return (
    <span
      className={cn("relative block shrink-0", className)}
      data-intro-target={introTarget || undefined}
    >
      <Image src={mark} alt="" fill sizes="40px" preload={preload} className="object-contain" />
    </span>
  );
}

/** Mark + live-text wordmark, matching the company profile header lockup. */
export function Logo({
  showDescriptor = true,
  preload = false,
  introTarget = false,
  onNavigate,
}: {
  showDescriptor?: boolean;
  preload?: boolean;
  introTarget?: boolean;
  /** Called when the link is followed (the mobile menu closes itself). */
  onNavigate?: (event: MouseEvent<HTMLAnchorElement>) => void;
}) {
  return (
    // Accessible name is built from the visible text (WCAG 2.5.3 label-in-name) plus "home".
    <Link
      href="/"
      onClick={onNavigate}
      className="inline-flex min-h-11 items-center gap-2.5 rounded-control pr-2 text-white"
    >
      <LogoMark className="size-8" preload={preload} introTarget={introTarget} />
      <span className="flex flex-col" data-intro-wordmark>
        <span className="font-display text-lg leading-6 font-semibold tracking-tight">
          {site.name}
        </span>
        {showDescriptor && (
          <span className="hidden text-xs leading-4 text-on-night-muted sm:block">
            {site.fullName}
          </span>
        )}
        <span className="sr-only">home</span>
      </span>
    </Link>
  );
}
