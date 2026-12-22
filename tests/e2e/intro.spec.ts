import { expect, test } from "@playwright/test";

/*
 * Homepage opening animation. Automated browsers never see it on a normal visit (so the other suites
 * test the page itself); `?intro=1` forces it here.
 */
test.describe("opening animation", () => {
  test.beforeEach(({}, info) => {
    test.skip(!["desktop", "mobile"].includes(info.project.name), "behaviour runs on Chromium");
  });

  test("plays once, lands on the header logo and reveals the page", async ({ page }) => {
    await page.goto("/?intro=1");
    const overlay = page.locator(".intro-overlay");
    await expect(overlay).toBeVisible();
    await expect(overlay).toHaveAttribute("aria-hidden", "true");
    await expect(page.locator(".intro-count")).toHaveText(/^\d{1,3}$/);
    await expect(overlay).toHaveAttribute("data-state", "gone", { timeout: 5_000 });
    await expect(overlay).toBeHidden();
    await expect(page.locator("html")).not.toHaveClass(/\bintro\b/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("[data-intro-target]")).toBeVisible();
  });

  test("any key skips it at once", async ({ page }) => {
    await page.goto("/?intro=1");
    await expect(page.locator(".intro-overlay")).toBeVisible();
    const overlay = page.locator(".intro-overlay");
    await expect(overlay).toHaveAttribute("data-state", "playing");
    await page.keyboard.press("Space");
    // The skip starts immediately (well before the ~1.2 s count-up would end)…
    await expect(overlay).not.toHaveAttribute("data-state", "playing", { timeout: 500 });
    // …and the short fly-and-fade then clears the overlay (slower only on a loaded machine).
    await expect(overlay).toHaveAttribute("data-state", "gone", { timeout: 5_000 });
  });

  test("never plays with reduced motion, on other pages, or on a normal automated visit", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/?intro=1");
    await expect(page.locator("html")).not.toHaveClass(/\bintro\b/);
    await expect(page.locator(".intro-overlay")).toBeHidden();

    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/contact?intro=1");
    await expect(page.locator("html")).not.toHaveClass(/\bintro\b/);
    await expect(page.locator(".intro-overlay")).toBeHidden();

    await page.goto("/");
    await expect(page.locator("html")).not.toHaveClass(/\bintro\b/);
    await expect(page.locator(".intro-overlay")).toBeHidden();
  });
});
