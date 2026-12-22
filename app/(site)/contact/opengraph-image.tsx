import { renderShareImage, shareImageSize } from "@/lib/share-image";

export const alt = "AIDIS · Discuss a project — Tell us about one task to improve";
export const size = shareImageSize;
export const contentType = "image/png";

export default function Image() {
  return renderShareImage({
    eyebrow: "AIDIS · Discuss a project",
    title: "Tell us about one task to improve",
  });
}
