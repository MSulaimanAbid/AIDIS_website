/**
 * @file Builds the social share image (Open Graph / Twitter card) for public pages.
 *
 * Why it exists: each route's opengraph-image file calls `renderShareImage` so
 * every shared link shows the same branded card with that page's title.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { site } from "@/lib/site";

/** Standard Open Graph image size in pixels. */
export const shareImageSize = { width: 1200, height: 630 };

/**
 * Social preview card: the official logo (unmodified file, its own background matches `deep`) with
 * the page title. Rendered at build time for each public route.
 *
 * Input: `title`, the page title; `eyebrow`, optional small line above it
 * (defaults to "AIDIS · AI & Data Intelligence Studio").
 * Output: a promise of an ImageResponse (a 1200×630 PNG).
 *
 * Why: gives links shared on social apps a consistent, readable preview.
 */
export async function renderShareImage({ eyebrow, title }: { eyebrow?: string; title: string }) {
  // Embed the logo as a data URL; the image renderer cannot fetch local files by path.
  const logo = await readFile(path.join(process.cwd(), "public/brand/aidis-logo.jpeg"));
  const logoSrc = `data:image/jpeg;base64,${logo.toString("base64")}`;
  return new ImageResponse(
    // ImageResponse supports only inline styles and flex layout, so every box sets display: flex.
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        background: "#16002f",
        color: "#f4f1f8",
        padding: "0 80px",
        gap: 56,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse needs a plain img */}
      <img src={logoSrc} width={300} height={300} alt="" />
      <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
        <div style={{ fontSize: 30, color: "#b9b2c5", display: "flex" }}>
          {eyebrow ?? `${site.name} · ${site.fullName}`}
        </div>
        <div
          style={{ fontSize: 64, fontWeight: 500, lineHeight: 1.1, marginTop: 20, display: "flex" }}
        >
          {title}
        </div>
        <div style={{ fontSize: 28, color: "#b9b2c5", marginTop: 32, display: "flex" }}>
          {site.tagline}
        </div>
      </div>
    </div>,
    shareImageSize,
  );
}
