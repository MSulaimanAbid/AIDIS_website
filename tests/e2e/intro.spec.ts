/**
 * @file End-to-end checks for the homepage opening animation (the intro).
 *
 * What it does: checks the intro shows and hands over to the page, that the
 * logo lands on the header logo, that Escape skips it, and that it plays only
 * when it should.
 *
 * Why it exists: a broken intro could cover the page, block clicks or replay
 * on every visit; these tests catch that.
 */
import { expect, test, type Page } from "@playwright/test";

/*
 * Homepage opening animation (second concept video; components/intro): a dark screen with the
 * AIDIS logo and a pixel loading bar, then the same logo shrinks and moves onto the header logo
 * while the homepage appears. It plays on the homepage only, once per browser tab, never with
 * reduced motion, and in automated browsers only when the URL asks for it with `?intro=1` (so the
 * rest of the suite is never held back by it).
 */

// Input: `page`. Output: a locator for the intro overlay. Why: used by almost every test below.
const overlay = (page: Page) => page.locator(".intro-overlay");

/** What recordIntro saw: whether the intro ran, whether the logo flew, and its landing error in px. */
type IntroLog = { sawIntro: boolean; flew: boolean; gap: number | null };

/**
 * Watch the animation from the first byte (a slow page load can outlast the 2 s sequence): note
 * whether <html> ever carried `intro`, and the moment the logo starts flying, measure where its
 * flight ends against the header logo.
 *
 * Input: `page`, a Playwright page, before it navigates.
 * Output: a promise that resolves once the watcher script is registered; results are
 * kept on `window.__intro` (read them with introLog).
 */
async function recordIntro(page: Page) {
  // The init script runs in the browser before any page script, so nothing is missed.
  await page.addInitScript(() => {
    const log = { sawIntro: false, flew: false, gap: null as number | null };
    (window as unknown as { __intro: typeof log }).__intro = log;
    // Re-check on every DOM or attribute change for the whole page.
    new MutationObserver(() => {
      if (document.documentElement?.classList.contains("intro")) log.sawIntro = true;
      const el = document.querySelector(".intro-overlay");
      // Measure only once, on the first moment the logo starts to fly.
      if (!log.flew && el?.getAttribute("data-state") === "flying") {
        log.flew = true;
        const mark = document.querySelector<HTMLElement>(".intro-mark")!;
        const anim = mark.getAnimations()[0];
        if (!anim) return;
        // Jump the flight to its last frame, measure, then put it back where it was.
        const now = anim.currentTime;
        anim.currentTime = Number(anim.effect!.getComputedTiming().endTime) - 0.01;
        const a = mark.getBoundingClientRect();
        const b = document.querySelector("[data-intro-target]")!.getBoundingClientRect();
        anim.currentTime = now;
        // The worst mismatch in position or size between the flying logo and the header logo.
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
// Input: `page` after recordIntro. Output: a promise of the IntroLog recorded in the browser.
const introLog = (page: Page) =>
  page.evaluate(() => (window as unknown as { __intro: IntroLog }).__intro);

/**
 * Pretend to be an ordinary browser, so the once-per-tab rule itself can be tested.
 *
 * Input: `page`, before it navigates.
 * Output: a promise that resolves once `navigator.webdriver` is made to report false.
 *
 * Why: the intro skips automated browsers unless `?intro=1` is set, so without this the
 * normal (no query) behaviour could not be tested.
 */
async function asVisitor(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false });
  });
}

test.describe("opening animation", () => {
  // Run only on the Chromium projects: the intro's behaviour does not depend on the browser.
  test.beforeEach(({}, info) => {
    test.skip(!["desktop", "mobile"].includes(info.project.name), "behaviour runs on Chromium");
  });

  // Proves the intro shows the logo and loading bar, is hidden from screen readers, ends quickly
  // and leaves nothing covering the page.
  test("shows the logo and a loading bar, then hands over to the page", async ({ page }) => {
    // "commit" returns as soon as the page starts loading, before the intro could finish.
    await page.goto("/?intro=1", { waitUntil: "commit" });
    await expect(page.locator("html")).toHaveClass(/\bintro\b/);
    await expect(overlay(page)).toBeVisible();
    await expect(overlay(page).locator(".intro-mark img")).toBeVisible();
    await expect(overlay(page).locator(".intro-bar")).toBeVisible();
    await expect(overlay(page)).toHaveAttribute("aria-hidden", "true");

    // On a normal load the whole sequence is short: well under the 7 s CSS failsafe.
    // Allow for a slow test machine: the limit is 6 s, and the CSS failsafe 7 s.
    await expect(page.locator("html")).not.toHaveClass(/\bintro\b/, { timeout: 7000 });
    await expect(overlay(page)).toBeHidden({ timeout: 7000 });
    const target = page.locator("[data-intro-target]").first();
    await expect(target).toBeVisible();
    await expect(target).toHaveCSS("opacity", "1");
    // Nothing covers the page afterwards: the hero action takes the pointer.
    const action = page
      .locator("section[aria-labelledby='hero-title']")
      .getByRole("link", { name: "Explore AIDIS" });
    const box = (await action.boundingBox())!;
    // Ask the browser which link sits at the centre of the button; an overlay would answer instead.
    const hit = await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.closest("a")?.getAttribute("href") ?? null,
      { x: box.x + box.width / 2, y: box.y + box.height / 2 },
    );
    expect(hit).toBe("#services");
  });

  // Proves the flying logo ends within 1px of the header logo, so the hand-over has no jump.
  test("the logo lands exactly on the header logo", async ({ page }) => {
    await recordIntro(page);
    await page.goto("/?intro=1");
    await expect.poll(async () => (await introLog(page)).flew, { timeout: 5000 }).toBe(true);
    const { gap } = await introLog(page);
    expect(gap).not.toBeNull();
    expect(gap!).toBeLessThanOrEqual(1);
  });

  // Proves visitors can skip the intro with Escape and land on the page almost at once.
  test("Escape skips straight to the page", async ({ page }) => {
    await page.goto("/?intro=1", { waitUntil: "commit" });
    await expect(overlay(page)).toBeVisible();
    // Wait until the intro is listening for keys, or the Escape press could be missed.
    await expect(overlay(page)).toHaveAttribute("data-ready", "");
    await page.keyboard.press("Escape");
    await expect(overlay(page)).toBeHidden({ timeout: 1000 });
    await expect(page.locator("html")).not.toHaveClass(/\bintro\b/);
  });

  /**
   * Reads the loading bar's current percentage.
   *
   * Input: `page` while the intro is showing.
   * Output: a promise of the bar's value, 0–100 (the `--intro-pct` the CSS animates).
   *
   * Why: the "NN%" text is drawn by a CSS counter, which tests cannot read as text.
   */
  const barPercent = (page: Page) =>
    page
      .locator(".intro-bar-fill")
      .evaluate((el) => Number(getComputedStyle(el).getPropertyValue("--intro-pct")));

  // Proves the bar waits at 90% while the page is still loading (here the fonts are held back
  // for 3 s) and only finishes once they arrive, so the page never appears half-loaded.
  test("waits at 90% until the page is ready", async ({ page }) => {
    let release!: () => void;
    const held = new Promise<void>((resolve) => (release = resolve));
    // Hold every font file until the test lets it through.
    await page.route("**/*.woff2", async (route) => {
      await held;
      await route.continue();
    });
    await page.goto("/?intro=1", { waitUntil: "commit" });
    await expect(overlay(page)).toHaveAttribute("data-ready", "", { timeout: 5000 });
    // Let stage 1 reach 90%, then keep waiting: the bar must hold there while the fonts are held.
    await expect.poll(() => barPercent(page), { timeout: 5000 }).toBe(90);
    await page.waitForTimeout(500);
    // Read everything at one moment, on the page's own clock.
    const state = await page.evaluate(() => ({
      now: performance.now(),
      intro: document.documentElement.classList.contains("intro"),
      loaded: document.querySelector(".intro-overlay")!.hasAttribute("data-loaded"),
      pct: getComputedStyle(document.querySelector(".intro-bar-fill")!).getPropertyValue(
        "--intro-pct",
      ),
    }));
    // After 5 s the intro stops waiting on purpose (tested below), so this must be earlier.
    expect(state.now, "checked before the 5 s wait limit").toBeLessThan(5000);
    expect(Number(state.pct)).toBe(90);
    expect(state.loaded).toBe(false);
    expect(state.intro).toBe(true);

    // Let the fonts through: the bar finishes and the page takes over.
    release();
    await expect(overlay(page)).toHaveAttribute("data-loaded", "", { timeout: 3000 });
    await expect(overlay(page)).toBeHidden({ timeout: 3000 });
    await expect(page.locator("[data-intro-target]").first()).toHaveCSS("opacity", "1");
  });

  // Proves a resource that never arrives cannot hold visitors back: the intro still ends with
  // the logo flight, about 6 s after the page started loading, and leaves the page usable.
  test("never waits longer than the time limit", async ({ page }) => {
    test.slow();
    await recordIntro(page);
    // Fonts never load in this test.
    await page.route("**/*.woff2", () => {});
    const start = Date.now();
    await page.goto("/?intro=1", { waitUntil: "commit" });
    await expect.poll(async () => (await introLog(page)).flew, { timeout: 8000 }).toBe(true);
    await expect(overlay(page)).toBeHidden({ timeout: 2000 });
    const took = Date.now() - start;
    expect(took).toBeGreaterThan(4500);
    expect(took).toBeLessThan(8000);
  });

  // Proves the other main pages are fetched in the background while the intro plays (the
  // phone menu hides their links, so they would not be fetched otherwise), making the first
  // click to them instant.
  test("loads the other main pages while it plays", async ({ page }) => {
    const fetched = new Set<string>();
    // Next.js fetches a page's data with an `RSC` request header.
    page.on("request", (req) => {
      if (req.headers()["rsc"]) fetched.add(new URL(req.url()).pathname);
    });
    await page.goto("/?intro=1", { waitUntil: "commit" });
    await expect(overlay(page)).toBeHidden({ timeout: 5000 });
    await expect
      .poll(() => ["/about", "/services", "/work", "/contact"].filter((p) => !fetched.has(p)))
      .toEqual([]);
  });

  // Proves the intro plays on the first homepage visit in a tab, then not after a reload or
  // when coming back to the homepage, so returning visitors are not made to wait.
  test("plays once per tab, not on later visits or navigation", async ({ page }) => {
    await asVisitor(page);
    await recordIntro(page);
    await page.goto("/");
    await expect.poll(async () => (await introLog(page)).sawIntro).toBe(true);
    await expect(overlay(page)).toBeHidden({ timeout: 5000 });

    // A reload re-runs the watcher with a fresh log, so sawIntro must stay false this time.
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

  // Proves the intro is homepage-only, even when another page's URL asks for it with `?intro=1`.
  test("never plays on other pages", async ({ page }) => {
    await asVisitor(page);
    await recordIntro(page);
    for (const path of ["/contact?intro=1", "/work", "/services"]) {
      await page.goto(path);
      await expect(page.locator("h1")).toBeVisible();
      expect((await introLog(page)).sawIntro, path).toBe(false);
    }
  });

  // Proves visitors who ask for reduced motion never get the animation, even with `?intro=1`.
  test("never plays with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/?intro=1");
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.locator("html")).not.toHaveClass(/\bintro\b/);
    await expect(overlay(page)).toBeHidden();
  });

  // Proves automated browsers see the homepage at once without `?intro=1`, so the rest of the
  // suite is not slowed down by the intro.
  test("automated browsers skip it unless asked", async ({ page }) => {
    await page.goto("/");
    const hero = page.locator("section[aria-labelledby='hero-title']");
    // The h1 is visually hidden text; the typed sentence is what shows.
    await expect(hero.locator(".typewriter")).toBeInViewport();
    await expect(page.locator("html")).not.toHaveClass(/\bintro\b/);
  });
});
