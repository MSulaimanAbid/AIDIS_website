import { expect, test } from "@playwright/test";

/*
 * Homepage opening animation: removed in the Dec 2026 redesign. components/intro/IntroOverlay is
 * kept in the repo but no longer mounted (app/layout.tsx, app/(site)/layout.tsx), so nothing of it
 * may reach a page: no overlay in the DOM, no boot script in the HTML, and <html> never carries
 * the `intro` class that used to hold the page back, not even with `?intro=1`, which used to force
 * the animation in automated browsers.
 */
test.describe("opening animation (removed)", () => {
  test.beforeEach(({}, info) => {
    test.skip(!["desktop", "mobile"].includes(info.project.name), "behaviour runs on Chromium");
  });

  for (const path of ["/", "/?intro=1", "/contact?intro=1"]) {
    test(`is not mounted on ${path}`, async ({ page }) => {
      // Record every class <html> carries, from before the first byte is parsed to after
      // hydration: a class added and removed again by a script still leaves an old value behind.
      await page.addInitScript(() => {
        const w = window as unknown as { __htmlClasses: string[] };
        w.__htmlClasses = [];
        const note = (value: string | null | undefined) => {
          if (value) w.__htmlClasses.push(value);
        };
        new MutationObserver((records) => {
          for (const r of records) {
            if (r.type === "attributes" && r.target === document.documentElement) {
              note(r.oldValue);
            }
          }
          note(document.documentElement?.className);
        }).observe(document, {
          subtree: true,
          childList: true,
          attributes: true,
          attributeFilter: ["class"],
          attributeOldValue: true,
        });
      });

      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      const html = await res!.text();
      expect(html).not.toContain("intro-overlay");
      expect(html).not.toContain("aidis-intro"); // the old boot script's sessionStorage key

      await expect(page.locator("h1")).toBeVisible();
      await page.waitForLoadState("load");
      await expect(page.locator(".intro-overlay")).toHaveCount(0);
      await expect(page.locator(".intro-count")).toHaveCount(0);
      await expect(page.locator("html")).not.toHaveClass(/\bintro\b/);
      const seen = await page.evaluate(
        () => (window as unknown as { __htmlClasses: string[] }).__htmlClasses,
      );
      expect(seen.filter((c) => /\bintro\b/.test(c))).toEqual([]);
    });
  }

  test("the homepage first screen is shown at once, with no input needed", async ({ page }) => {
    await page.goto("/?intro=1");
    // Nothing covers the page: the headline and its action take the pointer straight away.
    const hero = page.locator("section[aria-labelledby='hero-title']");
    await expect(hero.locator("h1")).toBeInViewport();
    const action = hero.getByRole("link", { name: "Discuss a project" });
    await expect(action).toBeInViewport();
    const box = (await action.boundingBox())!;
    const hit = await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.closest("a")?.textContent?.trim() ?? null,
      { x: box.x + box.width / 2, y: box.y + box.height / 2 },
    );
    expect(hit).toBe("Discuss a project");
  });
});
