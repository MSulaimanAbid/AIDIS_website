import { expect, test, type Page } from "@playwright/test";

/*
 * Homepage opening animation (second concept video; components/intro): a dark screen with the
 * AIDIS logo and a pixel loading bar, then the same logo shrinks and moves onto the header logo
 * while the homepage appears. It plays on the homepage only, once per browser tab, never with
 * reduced motion, and in automated browsers only when the URL asks for it with `?intro=1` (so the
 * rest of the suite is never held back by it).
 */

const overlay = (page: Page) => page.locator(".intro-overlay");

type IntroLog = { sawIntro: boolean; flew: boolean; gap: number | null };

/**
 * Watch the animation from the first byte (a slow page load can outlast the 2 s sequence): note
 * whether <html> ever carried `intro`, and the moment the logo starts flying, measure where its
 * flight ends against the header logo.
 */
async function recordIntro(page: Page) {
  await page.addInitScript(() => {
    const log = { sawIntro: false, flew: false, gap: null as number | null };
    (window as unknown as { __intro: typeof log }).__intro = log;
    new MutationObserver(() => {
      if (document.documentElement?.classList.contains("intro")) log.sawIntro = true;
      const el = document.querySelector(".intro-overlay");
      if (!log.flew && el?.getAttribute("data-state") === "flying") {
        log.flew = true;
        const mark = document.querySelector<HTMLElement>(".intro-mark")!;
        const anim = mark.getAnimations()[0];
        if (!anim) return;
        const now = anim.currentTime;
        anim.currentTime = Number(anim.effect!.getComputedTiming().endTime) - 0.01;
        const a = mark.getBoundingClientRect();
        const b = document.querySelector("[data-intro-target]")!.getBoundingClientRect();
        anim.currentTime = now;
        log.gap = Math.max(
          Math.abs(a.left - b.left),
          Math.abs(a.top - b.top),
          Math.abs(a.width - b.width),
          Math.abs(a.height - b.height),
        );
      }
    }).observe(document, { subtree: true, childList: true, attributes: true });
  });
}
const introLog = (page: Page) =>
  page.evaluate(() => (window as unknown as { __intro: IntroLog }).__intro);

/** Pretend to be an ordinary browser, so the once-per-tab rule itself can be tested. */
async function asVisitor(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false });
  });
}

test.describe("opening animation", () => {
  test.beforeEach(({}, info) => {
    test.skip(!["desktop", "mobile"].includes(info.project.name), "behaviour runs on Chromium");
  });

  test("shows the logo and a loading bar, then hands over to the page", async ({ page }) => {
    await page.goto("/?intro=1", { waitUntil: "commit" });
    await expect(page.locator("html")).toHaveClass(/\bintro\b/);
    await expect(overlay(page)).toBeVisible();
    await expect(overlay(page).locator(".intro-mark img")).toBeVisible();
    await expect(overlay(page).locator(".intro-bar")).toBeVisible();
    await expect(overlay(page)).toHaveAttribute("aria-hidden", "true");

    // The whole sequence is short: well under the 6 s CSS failsafe.
    await expect(page.locator("html")).not.toHaveClass(/\bintro\b/, { timeout: 4000 });
    await expect(overlay(page)).toBeHidden({ timeout: 4000 });
    const target = page.locator("[data-intro-target]").first();
    await expect(target).toBeVisible();
    await expect(target).toHaveCSS("opacity", "1");
    // Nothing covers the page afterwards: the hero action takes the pointer.
    const action = page
      .locator("section[aria-labelledby='hero-title']")
      .getByRole("link", { name: "Explore AIDIS" });
    const box = (await action.boundingBox())!;
    const hit = await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.closest("a")?.getAttribute("href") ?? null,
      { x: box.x + box.width / 2, y: box.y + box.height / 2 },
    );
    expect(hit).toBe("#services");
  });

  test("the logo lands exactly on the header logo", async ({ page }) => {
    await recordIntro(page);
    await page.goto("/?intro=1");
    await expect.poll(async () => (await introLog(page)).flew, { timeout: 5000 }).toBe(true);
    const { gap } = await introLog(page);
    expect(gap).not.toBeNull();
    expect(gap!).toBeLessThanOrEqual(1);
  });

  test("Escape skips straight to the page", async ({ page }) => {
    await page.goto("/?intro=1", { waitUntil: "commit" });
    await expect(overlay(page)).toBeVisible();
    await expect(overlay(page)).toHaveAttribute("data-ready", "");
    await page.keyboard.press("Escape");
    await expect(overlay(page)).toBeHidden({ timeout: 1000 });
    await expect(page.locator("html")).not.toHaveClass(/\bintro\b/);
  });

  test("plays once per tab, not on later visits or navigation", async ({ page }) => {
    await asVisitor(page);
    await recordIntro(page);
    await page.goto("/");
    await expect.poll(async () => (await introLog(page)).sawIntro).toBe(true);
    await expect(overlay(page)).toBeHidden({ timeout: 5000 });

    await page.reload();
    await expect(page.locator("h1")).toBeVisible();
    expect((await introLog(page)).sawIntro).toBe(false);

    // Client-side navigation away and back (works at every width: a project card, then the logo).
    await page.locator("main a[href='/work/scenthunt']").first().click();
    await expect(page).toHaveURL(/\/work\/scenthunt$/);
    await page.locator("header a[href='/']").first().click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator("html")).not.toHaveClass(/\bintro\b/);
    await expect(overlay(page)).toBeHidden();
  });

  test("never plays on other pages", async ({ page }) => {
    await asVisitor(page);
    await recordIntro(page);
    for (const path of ["/contact?intro=1", "/work", "/services"]) {
      await page.goto(path);
      await expect(page.locator("h1")).toBeVisible();
      expect((await introLog(page)).sawIntro, path).toBe(false);
    }
  });

  test("never plays with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/?intro=1");
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.locator("html")).not.toHaveClass(/\bintro\b/);
    await expect(overlay(page)).toBeHidden();
  });

  test("automated browsers skip it unless asked", async ({ page }) => {
    await page.goto("/");
    const hero = page.locator("section[aria-labelledby='hero-title']");
    // The h1 is visually hidden text; the typed sentence is what shows.
    await expect(hero.locator(".typewriter")).toBeInViewport();
    await expect(page.locator("html")).not.toHaveClass(/\bintro\b/);
  });
});
