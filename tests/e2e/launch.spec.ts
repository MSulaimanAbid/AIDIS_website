/**
 * @file End-to-end checks added in the pre-launch audit: real 404s on unknown detail pages, the
 * Thank-you page, the health check, structured data, the FAQ and share tags.
 *
 * Why: each of these is easy to break silently (a 200 on a missing page, a confirmation page
 * that claims success without a reference, metadata missing from the server HTML), so they are
 * checked against the running production build.
 */
import { expect, test, type Page } from "@playwright/test";

test.describe("launch readiness", () => {
  // Markup and status codes do not depend on the viewport, so run once.
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== "desktop", "viewport- and browser-independent");
  });

  // Proves an unknown service or project address returns a genuine 404 on its very first visit
  // (it used to stream a 200 first, a "soft 404" for search engines), with the not-found page.
  test("unknown detail pages are real 404s from the first request", async ({ request, page }) => {
    // A fresh slug each run, so no cached response can hide the first-visit behaviour.
    const stamp = Date.now().toString(36);
    for (const path of [`/services/missing-${stamp}`, `/work/missing-${stamp}`]) {
      const res = await request.get(path, { headers: { Accept: "text/html" } });
      expect(res.status(), path).toBe(404);
    }
    const res = await page.goto(`/services/also-missing-${stamp}`);
    expect(res?.status()).toBe(404);
    await expect(page.locator("h1")).toBeVisible();
    // Real pages are untouched.
    expect((await request.get("/services/ai")).status()).toBe(200);
    expect((await request.get("/work/bookflow")).status()).toBe(200);
  });

  // Proves the Thank-you page never claims a brief was received without a valid reference, and
  // never echoes arbitrary text from the address.
  test("thank-you page only confirms a well-formed reference", async ({ page }) => {
    await page.goto("/thank-you");
    await expect(page.getByText("No brief reference found")).toBeVisible();
    await expect(page.getByText("We received your project brief", { exact: true })).toHaveCount(0);
    await page.goto("/thank-you?ref=%3Cb%3Ehello%3C%2Fb%3E");
    await expect(page.getByText("No brief reference found")).toBeVisible();
    await expect(page.getByText("hello")).toHaveCount(0);
    await page.goto("/thank-you?ref=AID-ABCD-1234");
    await expect(page.getByText("We received your project brief", { exact: true })).toBeVisible();
    await expect(page.getByText("AID-ABCD-1234")).toBeVisible();
    // Never indexed, and not listed in the sitemap.
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    const sitemap = await (await page.request.get("/sitemap.xml")).text();
    expect(sitemap).not.toContain("/thank-you");
  });

  // Proves the health check reports "ok" with no internal details (it needs the database).
  test("health check answers ok and reveals nothing else", async ({ request }) => {
    const res = await request.get("/api/health");
    expect(res.status()).toBe(200);
    expect(await res.json()).toEqual({ status: "ok" });
    expect(res.headers()["cache-control"]).toContain("no-store");
  });

  // Proves the homepage carries valid Organization + WebSite structured data in its HTML.
  test("homepage has Organization structured data", async ({ request }) => {
    const html = await (await request.get("/")).text();
    const match = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html);
    expect(match).not.toBeNull();
    const data = JSON.parse(match![1]);
    const types = data["@graph"].map((n: { "@type": string }) => n["@type"]);
    expect(types).toEqual(["Organization", "WebSite"]);
  });

  /**
   * Reads one meta tag's content from server HTML.
   *
   * Input: `html`, the page source; `attr`, "name" or "property"; `key`, e.g. "og:image".
   * Output: the content value, or null when the tag is missing.
   *
   * Why: share cards are read from the raw HTML by social networks, without JavaScript.
   */
  const metaContent = (html: string, attr: string, key: string) =>
    new RegExp(`<meta ${attr}="${key}" content="([^"]*)"`).exec(html)?.[1] ?? null;

  // Proves every public page, Privacy included, ships full share tags in its server HTML.
  test("share tags are present in the server HTML", async ({ request }) => {
    const sitemap = await (await request.get("/sitemap.xml")).text();
    const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
    for (const path of [...paths, "/privacy"]) {
      const html = await (await request.get(path)).text();
      for (const key of ["og:title", "og:description", "og:type", "og:url", "og:image"]) {
        expect(metaContent(html, "property", key), `${path} ${key}`).toBeTruthy();
      }
      expect(metaContent(html, "name", "twitter:card"), path).toBe("summary_large_image");
      expect(metaContent(html, "property", "og:image:width"), path).toBe("1200");
      expect(metaContent(html, "property", "og:image:height"), path).toBe("630");
    }
  });

  /**
   * Opens the Contact page's FAQ row for a question.
   *
   * Input: `page`; `question`, the question text.
   * Output: a promise of the row's <details> locator.
   */
  const faqRow = async (page: Page, question: string) => {
    await page.goto("/contact");
    return page.locator("details", { has: page.locator("summary", { hasText: question }) });
  };

  // Proves FAQ rows open from the keyboard and show their answer.
  test("FAQ rows open with the keyboard", async ({ page }) => {
    const row = await faqRow(page, "How do we start working together?");
    await expect(row.getByText(/With a paid pilot on one workflow/)).toBeHidden();
    await row.locator("summary").focus();
    await page.keyboard.press("Enter");
    await expect(row.getByText(/With a paid pilot on one workflow/)).toBeVisible();
  });
});
