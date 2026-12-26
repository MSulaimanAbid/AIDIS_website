/**
 * @file Social share image (Open Graph card) for the Services overview page.
 *
 * What it does: tells Next.js the image's alt text, size and type, and draws the card with
 * the shared renderShareImage helper.
 *
 * Why it exists: Next.js picks up an `opengraph-image` file next to a page and uses it as
 * the preview picture when the link is shared. The text matches the page.
 */
import { renderShareImage, shareImageSize } from "@/lib/share-image";

export const alt = "AIDIS · Services — AI, software, web, analytics and automation";
export const size = shareImageSize;
export const contentType = "image/png";

/**
 * Draws the share card for this page.
 *
 * Input: none.
 * Output: the PNG image response made by renderShareImage.
 *
 * Why: Next.js calls this default export to build the preview picture; the eyebrow names the page and the title sums up the services.
 */
export default function Image() {
  return renderShareImage({
    eyebrow: "AIDIS · Services",
    title: "AI, software, web, analytics and automation",
  });
}
