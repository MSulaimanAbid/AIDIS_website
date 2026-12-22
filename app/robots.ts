import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/metadata";

/** Only production builds may be indexed; staging and local builds block all crawlers. */
export default function robots(): MetadataRoute.Robots {
  if (process.env.APP_ENV !== "production") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api"] },
    sitemap: new URL("/sitemap.xml", siteOrigin).toString(),
  };
}
