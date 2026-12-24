import { renderShareImage, shareImageSize } from "@/lib/share-image";
import { site } from "@/lib/site";

export const alt = `${site.name} — ${site.headline}`;
export const size = shareImageSize;
export const contentType = "image/png";

export default function Image() {
  return renderShareImage({ title: site.headline });
}
