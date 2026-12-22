import { renderShareImage, shareImageSize } from "@/lib/share-image";

export const alt = "AIDIS · Services — AI, software, web, analytics and automation";
export const size = shareImageSize;
export const contentType = "image/png";

export default function Image() {
  return renderShareImage({
    eyebrow: "AIDIS · Services",
    title: "AI, software, web, analytics and automation",
  });
}
