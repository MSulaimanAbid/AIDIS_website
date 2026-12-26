/**
 * @file Social share image (Open Graph card) for the homepage.
 *
 * What it does: tells Next.js the image's alt text, size and type, and draws the card with
 * the shared renderShareImage helper.
 *
 * Why it exists: Next.js picks up an `opengraph-image` file next to a page and uses it as
 * the preview picture when the link is shared. It also serves as the default card for pages without their own.
 */
import { renderShareImage, shareImageSize } from "@/lib/share-image";
import { site } from "@/lib/site";

export const alt = `${site.name} — ${site.headline}`;
export const size = shareImageSize;
export const contentType = "image/png";

/**
 * Draws the homepage share card.
 *
 * Input: none.
 * Output: the PNG image response made by renderShareImage.
 *
 * Why: shows the site headline; no eyebrow is passed, so the helper uses its default
 * (site name and full name).
 */
export default function Image() {
  return renderShareImage({ title: site.headline });
}
