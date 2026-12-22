import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { site } from "@/lib/site";

export const shareImageSize = { width: 1200, height: 630 };

/**
 * Social preview card: the official logo (unmodified file, its own background matches `deep`) with
 * the page title. Rendered at build time for each public route.
 */
export async function renderShareImage({ eyebrow, title }: { eyebrow?: string; title: string }) {
  const logo = await readFile(path.join(process.cwd(), "public/brand/aidis-logo.jpeg"));
  const logoSrc = `data:image/jpeg;base64,${logo.toString("base64")}`;
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        background: "#16002f",
        color: "#ffffff",
        padding: "0 80px",
        gap: 56,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse needs a plain img */}
      <img src={logoSrc} width={300} height={300} alt="" />
      <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
        <div style={{ fontSize: 30, color: "#dccbfa", display: "flex" }}>
          {eyebrow ?? `${site.name} · ${site.fullName}`}
        </div>
        <div
          style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.1, marginTop: 20, display: "flex" }}
        >
          {title}
        </div>
        <div style={{ fontSize: 28, color: "#b9a6d6", marginTop: 32, display: "flex" }}>
          {site.supportingTagline}
        </div>
      </div>
    </div>,
    shareImageSize,
  );
}
