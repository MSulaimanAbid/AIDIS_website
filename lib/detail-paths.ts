/**
 * @file Knows which /services/<slug> and /work/<slug> addresses really exist.
 *
 * What it does: checks a request path against the published service and project slugs.
 *
 * Why it exists: proxy.ts uses it to answer unknown slugs with a genuine 404 before the page
 * starts streaming (with Cache Components a page's own notFound() comes too late to change the
 * 200 status). Kept apart from proxy.ts so it can be unit tested without Clerk.
 */
import { publishedProjects } from "@/content/projects";
import { services } from "@/content/services";

/** The slugs each detail route really has (the same lists their generateStaticParams use). */
const knownSlugs: Record<string, ReadonlySet<string>> = {
  services: new Set(services.map((s) => s.slug)),
  work: new Set(publishedProjects.map((p) => p.slug)),
};

/**
 * Decides whether a /services/<slug> or /work/<slug> address points at nothing.
 *
 * Input: `pathname`, the request path (e.g. "/services/ai").
 * Output: true when the path is a detail address whose slug is unknown (or cannot be decoded);
 * false otherwise, including every other path, which this check leaves alone.
 *
 * Why: lets the proxy answer unknown slugs with a 404 before the page starts streaming.
 */
export function isUnknownDetailPath(pathname: string): boolean {
  // "/services/<slug>" or "/work/<slug>", with an optional trailing slash.
  const match = /^\/(services|work)\/([^/]+)\/?$/.exec(pathname);
  if (!match) return false;
  try {
    return !knownSlugs[match[1]].has(decodeURIComponent(match[2]));
  } catch {
    // A malformed escape such as "%E0" cannot name a real page.
    return true;
  }
}
