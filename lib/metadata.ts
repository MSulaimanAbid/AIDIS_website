/**
 * @file Shared page metadata (titles, descriptions, canonical URLs, social previews).
 *
 * Why it exists: every public page builds its Next.js `metadata` the same way
 * through `pageMetadata`, so titles and share cards stay consistent.
 */
import type { Metadata } from "next";
import { site } from "@/lib/site";

/**
 * Public origin for canonical URLs, sitemap and share images. Read at build time; not a secret.
 * Production builds must set APP_ORIGIN to the live domain.
 */
export const siteOrigin = new URL(process.env.APP_ORIGIN ?? "http://localhost:3000");

/**
 * Title, description, canonical URL and social preview text for one public route.
 *
 * Input: `title` (optional page title; omit for the homepage), `description`,
 * `path` (the route, e.g. "/about") and `index` (false to ask search engines
 * not to index the page; default true).
 * Output: a Next.js Metadata object.
 *
 * Why: one place decides how titles read ("Page · AIDIS") and what Open Graph
 * and Twitter cards contain.
 */
export function pageMetadata({
  title,
  description,
  path,
  index = true,
}: {
  title?: string;
  description: string;
  path: string;
  index?: boolean;
}): Metadata {
  // The homepage has no page title, so it uses "AIDIS — full name" instead.
  const fullTitle = title ? `${title} · ${site.name}` : `${site.name} — ${site.fullName}`;
  return {
    // Only set `title` when given, so the root layout's default/template applies.
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: path },
    openGraph: {
      title: fullTitle,
      description,
      url: path,
      siteName: `${site.name} — ${site.fullName}`,
      type: "website",
      locale: "en",
    },
    twitter: { card: "summary_large_image", title: fullTitle, description },
    // Hidden pages still let crawlers follow their links.
    ...(index ? {} : { robots: { index: false, follow: true } }),
  };
}
