import type { MetadataRoute } from "next";
import { publishedProjects } from "@/content/projects";
import { services } from "@/content/services";
import { siteOrigin } from "@/lib/metadata";

/** Indexable public pages only (privacy stays out while it is a draft; /admin and /api never). */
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
  return paths.map((p) => ({ url: new URL(p, siteOrigin).toString() }));
}
