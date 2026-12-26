/**
 * @file Generates /robots.txt.
 *
 * What it does: in production, lets crawlers index the public site (but not
 * /admin or /api) and points them at the sitemap; everywhere else, blocks all
 * crawlers.
 *
 * Why it exists: staging and local builds must never show up in search
 * results, and staff and API routes are never meant to be indexed.
 */
import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/metadata";

/**
 * Builds the robots.txt rules.
 *
 * Input: none (reads APP_ENV from the environment).
 * Output: the robots rules, plus the sitemap URL in production.
 *
 * Why: only production builds may be indexed; staging and local builds block
 * all crawlers.
 */
export default function robots(): MetadataRoute.Robots {
  if (process.env.APP_ENV !== "production") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api"] },
    sitemap: new URL("/sitemap.xml", siteOrigin).toString(),
  };
}
