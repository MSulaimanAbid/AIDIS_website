import { renderShareImage, shareImageSize } from "@/lib/share-image";

export const alt = "AIDIS · About AIDIS — A technology studio based in Pakistan";
export const size = shareImageSize;
export const contentType = "image/png";

export default function Image() {
  return renderShareImage({
    eyebrow: "AIDIS · About AIDIS",
    title: "A technology studio based in Pakistan",
  });
}
