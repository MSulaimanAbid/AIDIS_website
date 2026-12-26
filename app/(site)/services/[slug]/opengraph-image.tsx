/**
 * @file Social share image (Open Graph card) for one service page (/services/[slug]).
 *
 * What it does: looks up the service from the URL slug and draws a card with its title.
 *
 * Why it exists: each service gets its own preview picture when its link is shared, so the
 * card names the service instead of showing a generic one.
 */
import { getService } from "@/content/services";
import { renderShareImage, shareImageSize } from "@/lib/share-image";

export const alt = "AIDIS service";
export const size = shareImageSize;
export const contentType = "image/png";

/**
 * Draws the share card for one service.
 *
 * Input: `params`, a Promise holding the route's `slug` (Next.js passes route params as a Promise).
 * Output: a Promise of the PNG image response made by renderShareImage.
 *
 * Why: puts the service title on the card; an unknown slug falls back to "Services" so the
 * image still renders.
 */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const service = getService((await params).slug);
  return renderShareImage({ eyebrow: "AIDIS · Services", title: service?.title ?? "Services" });
}
