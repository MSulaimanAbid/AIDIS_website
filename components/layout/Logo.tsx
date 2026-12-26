/**
 * @file The AIDIS logo: the image mark on its own, and the mark plus wordmark as a home link.
 *
 * Why it exists: the header, footer and mobile menu all show the same logo, so it is built once.
 */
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
 *
 * Input: `className`, sets the size; `preload`, loads the image early (above the fold);
 * `introTarget`, marks this mark as the opening animation's landing spot.
 * Output: a sized <span> holding the logo image (decorative, empty alt).
 *
 * Why: the mark is reused in several places and must look identical everywhere.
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
      // `|| undefined` drops the attribute entirely when false, so only one element matches.
      data-intro-target={introTarget || undefined}
    >
      <Image src={mark} alt="" fill sizes="40px" preload={preload} className="object-contain" />
    </span>
  );
}

/**
 * Mark + live-text wordmark, matching the company profile header lockup.
 *
 * Input: `showDescriptor`, shows the full company name under "AIDIS" (from 640px);
 * `preload` and `introTarget`, passed to LogoMark; `onNavigate`, optional click handler.
 * Output: a link to the homepage with the mark and the name.
 *
 * Why: the logo is the standard way back to the homepage.
 */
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
      className="inline-flex min-h-11 items-center gap-3 pr-2 text-ink"
    >
      <LogoMark className="size-8" preload={preload} introTarget={introTarget} />
      <span
        // The last child is read by screen readers only, so the link is announced as "AIDIS ... home".
        className="flex flex-col"
        data-intro-wordmark
      >
        <span className="font-display text-xl leading-6 tracking-wide uppercase">{site.name}</span>
        {showDescriptor && (
          <span className="hidden pixel text-[0.625rem] leading-4 text-faint sm:block">
            {site.fullName}
          </span>
        )}
        <span className="sr-only">home</span>
      </span>
    </Link>
  );
}
