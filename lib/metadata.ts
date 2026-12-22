import type { Metadata } from "next";
import { site } from "@/lib/site";

/**
 * Public origin for canonical URLs, sitemap and share images. Read at build time; not a secret.
 * Production builds must set APP_ORIGIN to the live domain.
 */
export const siteOrigin = new URL(process.env.APP_ORIGIN ?? "http://localhost:3000");

/** Title, description, canonical URL and social preview text for one public route. */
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
  const fullTitle = title ? `${title} · ${site.name}` : `${site.name} — ${site.fullName}`;
  return {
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
    ...(index ? {} : { robots: { index: false, follow: true } }),
  };
}
