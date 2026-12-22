import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Projects narrower than the lg breakpoint (1024px) get the compact header and menu dialog.
const isMobile = (name: string) => ["mobile", "tablet", "iphone"].includes(name);

test.describe("site shell", () => {
  test("home has one H1 with the official tagline and landmark structure", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveText(/Your Business\.\s*Smarter with AI\./);
    await expect(page.getByRole("banner")).toBeVisible();
    await expect(page.getByRole("main")).toBeVisible();
    await expect(page.getByRole("contentinfo")).toContainText("Smart Decisions. Smart Solutions.");
  });

  test("homepage hero is minimal and both actions work", async ({ page }) => {
    await page.goto("/");
    const hero = page.locator("section[aria-labelledby='hero-title']");
    await expect(hero.locator("h1")).toHaveText("Your Business.Smarter with AI.");
    // No label pill above the headline (removed in the Dec 2026 hero update).
    await expect(hero).not.toContainText("AI & Data Intelligence Studio · Pakistan");
    // No dashboard in the first screen (Dec 2026 brief); the demo lives on /services/automation.
    await expect(page.locator("#order-review-title")).toHaveCount(0);
    await hero.getByRole("link", { name: "Explore what we do" }).click();
    await expect(page).toHaveURL(/#services$/);
    await expect(page.locator("#services-title")).toBeInViewport();
    await expect(page.locator("#services").getByRole("link")).toHaveCount(6); // 5 cards + "All services"
    await hero.getByRole("link", { name: "Discuss a project" }).click();
    await expect(page).toHaveURL(/\/contact$/);
  });

  test("skip link is the first tab stop and moves focus to main", async ({ page, browserName }) => {
    await page.goto("/");
    const skip = page.getByRole("link", { name: "Skip to main content" });
    if (browserName === "webkit") {
      // Safari tabs to links only with "full keyboard access" on, which Playwright's WebKit
      // can't switch on; check the rest of the behaviour from a focused skip link.
      await skip.focus();
    } else {
      await page.keyboard.press("Tab");
    }
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press("Enter");
    await expect(page.locator("#main")).toBeFocused();
  });

  test("desktop header shows centred nav and primary action", async ({ page }, info) => {
    test.skip(isMobile(info.project.name), "desktop only");
    await page.goto("/");
    const header = page.getByRole("banner");
    for (const name of ["Home", "About", "Services", "Work"]) {
      await expect(header.getByRole("link", { name, exact: true })).toBeVisible();
    }
    await expect(header.getByRole("link", { name: "Discuss a project" })).toBeVisible();
    await expect(header.getByRole("button", { name: "Open menu" })).toBeHidden();
    await expect(header.getByRole("link", { name: "Home", exact: true })).toHaveAttribute(
      "aria-current",
      "page",
    );
    // Compact 64px bar, still in place after scrolling (fixed).
    const box = await header.boundingBox();
    expect(Math.round(box!.height)).toBe(64);
    await page.mouse.wheel(0, 1200);
    await expect(header.getByRole("link", { name: "Discuss a project" })).toBeInViewport();
  });

  test("mobile menu is an accessible dialog with Escape, Close and focus return", async ({
    page,
  }, info) => {
    test.skip(!isMobile(info.project.name), "mobile only");
    await page.goto("/");
    const header = page.getByRole("banner");
    expect(Math.round((await header.boundingBox())!.height)).toBe(64); // compact bar

    const trigger = page.getByRole("button", { name: "Open menu" });
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await trigger.click();
    const dialog = page.getByRole("dialog", { name: "AIDIS menu" });
    await expect(dialog).toBeVisible();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();

    await trigger.click();
    await expect(trigger).toHaveAttribute("data-state", "open"); // icon morphs to an X
    await dialog.getByRole("button", { name: "Close menu" }).click();
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveAttribute("data-state", "closed");
  });

  test("a double tap on the menu button leaves the menu open", async ({ page }, info) => {
    test.skip(!isMobile(info.project.name), "mobile only");
    await page.goto("/services");
    const trigger = page.getByRole("button", { name: "Open menu" });
    const dialog = page.getByRole("dialog", { name: "AIDIS menu" });
    // Make sure the page is interactive first: open and close the menu once.
    await expect(async () => {
      await trigger.click();
      await expect(dialog).toBeVisible({ timeout: 1000 });
    }).toPass();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    const box = (await trigger.boundingBox())!;
    // Record when each tap really reached the page: on a loaded machine the second click can
    // arrive well after the 150ms the test waits, and a tap that late rightly closes the menu.
    await page.evaluate(() => {
      const w = window as unknown as { taps: number[] };
      w.taps = [];
      document.addEventListener("click", (e) => w.taps.push(e.timeStamp), true);
    });
    for (let attempt = 0; attempt < 4; attempt++) {
      await page.evaluate(() => ((window as unknown as { taps: number[] }).taps = []));
      // The second tap lands where the X appears; it must not close the menu it just opened.
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await page.waitForTimeout(150);
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await page.waitForTimeout(800);
      const [first, second] = await page.evaluate(
        () => (window as unknown as { taps: number[] }).taps,
      );
      if (second - first < 450) {
        await expect(dialog).toBeVisible();
        return;
      }
      // Too far apart to be a double tap: reset and try again.
      if (await dialog.isVisible()) await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
    }
    throw new Error("Could not deliver two taps within 450ms on this machine");
  });

  test("mobile menu lists Contact, locks page scroll and closes on navigation", async ({
    page,
  }, info) => {
    test.skip(!isMobile(info.project.name), "mobile only");
    await page.goto("/services");
    const header = page.locator("[data-site-header]");
    // Header hides on scroll down (retried until the client effect has hydrated)…
    await expect(async () => {
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      await page.waitForTimeout(50);
      await page.evaluate(() => window.scrollTo({ top: 600, behavior: "instant" }));
      await expect(header).toHaveAttribute("data-hidden", "", { timeout: 500 });
    }).toPass();
    await page.evaluate(() => window.scrollTo({ top: 500, behavior: "instant" })); // …and returns on scroll up
    await expect(header).not.toHaveAttribute("data-hidden");
    await page.getByRole("button", { name: "Open menu" }).click();
    const dialog = page.getByRole("dialog", { name: "AIDIS menu" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("link", { name: "Services", exact: true })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(page.locator("html")).toHaveCSS("overflow", "hidden");

    await dialog.getByRole("link", { name: "Contact", exact: true }).click();
    await expect(page).toHaveURL(/\/contact$/);
    await expect(dialog).toBeHidden();
    await expect(page.locator("html")).not.toHaveCSS("overflow", "hidden");
  });

  test("mobile header hides while scrolling down and returns on scroll up", async ({
    page,
  }, info) => {
    test.skip(!isMobile(info.project.name), "mobile only");
    await page.goto("/services");
    const header = page.locator("[data-site-header]");
    await expect(header).not.toHaveAttribute("data-hidden");
    await expect(async () => {
      for (const y of [0, 200, 500, 900]) {
        await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
        await page.waitForTimeout(60);
      }
      await expect(header).toHaveAttribute("data-hidden", "", { timeout: 500 });
    }).toPass();
    await expect(header).toHaveAttribute("data-scrolled", "");
    await page.evaluate(() => window.scrollTo({ top: 700, behavior: "instant" }));
    await expect(header).not.toHaveAttribute("data-hidden");
  });

  test("first action is visible at 360×740 without scrolling", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "phone layout, checked once");
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/");
    await expect(
      page.getByRole("main").getByRole("link", { name: "Discuss a project" }),
    ).toBeInViewport();
  });

  test("no horizontal overflow at 320px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto("/");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("404 page offers services and contact links", async ({ page }) => {
    const res = await page.goto("/this-page-does-not-exist");
    expect(res?.status()).toBe(404);
    await expect(page.locator("h1")).toHaveText("We couldn’t find that page");
    await expect(page.getByRole("main").getByRole("link", { name: "Automation" })).toBeVisible();
  });

  for (const path of ["/", "/this-page-does-not-exist"]) {
    test(`no axe WCAG A/AA violations on ${path}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(path);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    });
  }
});
