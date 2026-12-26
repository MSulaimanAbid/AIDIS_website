/**
 * @file Social share image (Open Graph card) for one project page (/work/[slug]).
 *
 * What it does: looks up the published project from the URL slug and draws a card with its title.
 *
 * Why it exists: each project gets its own preview picture when shared, and fictional demos
 * are labelled as such on the card too, so a shared link never passes a demo off as real work.
 */
import { getPublishedProject } from "@/content/projects";
import { renderShareImage, shareImageSize } from "@/lib/share-image";

export const alt = "AIDIS sample workflow";
export const size = shareImageSize;
export const contentType = "image/png";

/**
 * Draws the share card for one project.
 *
 * Input: `params`, a Promise holding the route's `slug`.
 * Output: a Promise of the PNG image response made by renderShareImage.
 *
 * Why: puts the project title on the card; unknown slugs fall back to "Work".
 */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const project = getPublishedProject((await params).slug);
  return renderShareImage({
    // A project published as a fictional demo says so in the eyebrow.
    eyebrow:
      project?.kind === "published" && project.evidencePermission === "fictional-demo"
        ? "AIDIS · Work · Fictional prototype"
        : "AIDIS · Work",
    title: project?.title ?? "Work",
  });
}
