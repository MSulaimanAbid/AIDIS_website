import { getPublishedProject } from "@/content/projects";
import { renderShareImage, shareImageSize } from "@/lib/share-image";

export const alt = "AIDIS sample workflow";
export const size = shareImageSize;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const project = getPublishedProject((await params).slug);
  return renderShareImage({
    eyebrow:
      project?.kind === "published" && project.evidencePermission === "fictional-demo"
        ? "AIDIS · Work · Fictional prototype"
        : "AIDIS · Work",
    title: project?.title ?? "Work",
  });
}
