import { getService } from "@/content/services";
import { renderShareImage, shareImageSize } from "@/lib/share-image";

export const alt = "AIDIS service";
export const size = shareImageSize;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const service = getService((await params).slug);
  return renderShareImage({ eyebrow: "AIDIS · Services", title: service?.title ?? "Services" });
}
