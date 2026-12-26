/**
 * @file Social share image (Open Graph card) for the Privacy page.
 *
 * What it does: tells Next.js the image's alt text, size and type, and draws the card with
 * the shared renderShareImage helper.
 *
 * Why it exists: every other public page has its own share card; without one the Privacy page
 * had no preview picture when its link is shared. The text matches the page.
 */
import { renderShareImage, shareImageSize } from "@/lib/share-image";

export const alt = "AIDIS · Privacy — How we handle information sent through this website";
export const size = shareImageSize;
export const contentType = "image/png";

/**
 * Draws the share card for this page.
 *
 * Input: none.
 * Output: the PNG image response made by renderShareImage.
 *
 * Why: Next.js calls this default export to build the preview picture; the eyebrow names the
 * page and the title repeats its description.
 */
export default function Image() {
  return renderShareImage({
    eyebrow: "AIDIS · Privacy",
    title: "How we handle information sent through this website",
  });
}
