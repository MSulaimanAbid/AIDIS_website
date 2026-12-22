import { renderShareImage, shareImageSize } from "@/lib/share-image";

export const alt = "AIDIS · Work — Sample workflows and research projects";
export const size = shareImageSize;
export const contentType = "image/png";

export default function Image() {
  return renderShareImage({
    eyebrow: "AIDIS · Work",
    title: "Sample workflows and research projects",
  });
}
