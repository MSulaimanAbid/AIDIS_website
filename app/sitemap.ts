/**
 * @file Generates /sitemap.xml.
 *
 * What it does: lists the public pages, including every service page and
 * every published project page, as absolute URLs.
 *
 * Why it exists: helps search engines find all indexable pages; robots.ts
 * points crawlers here in production.
 */
import type { MetadataRoute } from "next";
import { publishedProjects } from "@/content/projects";
import { services } from "@/content/services";
import { siteOrigin } from "@/lib/metadata";

/**
 * Builds the sitemap entries.
 *
 * Input: none (reads the services and published projects content).
 * Output: one `{ url }` entry per indexable page.
 *
 * Why: indexable public pages only (privacy stays out while it is a draft;
 * /admin and /api never). Service and project pages come from the content
 * files, so new ones are added automatically.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "/",
    "/services",
    ...services.map((s) => `/services/${s.slug}`),
    "/work",
    ...publishedProjects.map((p) => `/work/${p.slug}`),
    "/about",
    "/contact",
  ];
  // Turn each path into a full URL on the site's origin.
  return paths.map((p) => ({ url: new URL(p, siteOrigin).toString() }));
}
