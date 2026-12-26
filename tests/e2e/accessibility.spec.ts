/**
 * @file End-to-end accessibility checks beyond the automatic axe scan.
 *
 * What it does: checks zoom reflow, WCAG text-spacing overrides, keyboard-only
 * use of the contact form, visible focus rings, reduced motion and phone touch
 * target sizes.
 *
 * Why it exists: axe cannot judge these by itself; they need a real browser
 * that zooms, types, tabs and measures.
 */
import { expect, test, type Page } from "@playwright/test";

/* Roadmap §10.3 / §11.1 accessibility checks beyond axe: zoom, text spacing, keyboard-only use,
 * reduced motion and touch targets. */

// One page per template type, so each layout is checked at least once.
const publicRoutes = [
  "/",
  "/services",
  "/services/automation",
  "/work",
  "/work/retail-analytics",
  "/about",
  "/contact",
];

/**
 * Measures horizontal overflow on the current page.
 *
 * Input: `page`, a loaded Playwright page.
 * Output: a promise of the number of CSS pixels the page is wider than the window
 * (0 or less means no sideways scrolling).
 *
 * Why: sideways scrolling is the clearest sign that a layout failed to reflow.
 */
const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

// Layout resilience: the pages must reflow when zoomed or when users force wider text spacing.
test.describe("zoom and text spacing", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== "desktop", "checked once"));

  // 200% browser zoom on a 1440px window lays out at 720 CSS px.
  for (const route of publicRoutes) {
    // Proves the page fits a 200% zoomed window with no sideways scroll and the heading still shows.
    test(`${route} reflows at 200% zoom without sideways scrolling`, async ({ page }) => {
      await page.setViewportSize({ width: 720, height: 450 });
      await page.goto(route);
      expect(await overflow(page)).toBeLessThanOrEqual(0);
      await expect(page.locator("h1")).toBeVisible();
    });
  }

  // WCAG 1.4.12: content must survive user text-spacing overrides.
  for (const route of ["/", "/contact", "/work/retail-analytics"]) {
    // Proves wider line, letter, word and paragraph spacing neither overflows the page nor clips controls.
    test(`${route} survives WCAG text-spacing overrides`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(route);
      // Inject the exact spacing values from WCAG 1.4.12.
      await page.addStyleTag({
        content: `* { line-height: 1.5 !important; letter-spacing: 0.12em !important;
          word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }`,
      });
      expect(await overflow(page)).toBeLessThanOrEqual(0);
      // No control text is clipped by a fixed-height box.
      const clipped = await page.$$eval("a, button, label", (els) =>
        els
          .filter((el) => {
            const s = getComputedStyle(el);
            // Hidden overflow plus content taller than the box means text is cut off.
            return s.overflow === "hidden" && el.scrollHeight > el.clientHeight + 1;
          })
          .map((el) => el.textContent?.trim()),
      );
      expect(clipped).toEqual([]);
    });
  }
});

// Keyboard users must be able to do everything a mouse user can, and always see where focus is.
test.describe("keyboard only", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== "desktop", "checked once"));

  // Proves a visitor can open a brief, fill every field in tab order and send it with keys only.
  test("the contact form can be completed and sent without a mouse", async ({ page }, info) => {
    // A unique fake client IP per run keeps this test clear of the form's rate limit.
    await page.setExtraHTTPHeaders({
      "x-forwarded-for": `10.253.${info.workerIndex % 250}.${Date.now() % 250}`,
    });
    await page.goto("/contact");
    await page.locator("form[data-ready]").waitFor({ state: "attached" }); // hydrated first
    // A service card opens its brief popup from the keyboard.
    const card = page.locator("#brief a[data-service='analytics']");
    await card.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog", { name: "Discuss a reporting dashboard" })).toBeVisible();
    // Walk the fields in tab order, checking focus lands where expected each time.
    const name = page.getByLabel("Name");
    await name.focus();
    await page.keyboard.type("TEST Keyboard Visitor");
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("Email")).toBeFocused();
    await page.keyboard.type("keyboard@example.com");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("textbox", { name: /Company/ })).toBeFocused();
    await page.keyboard.press("Tab"); // the card is the service: no service field
    await expect(page.getByLabel("What would you like to improve?")).toBeFocused();
    await page.keyboard.type(
      "TEST: we want one weekly sales summary instead of five spreadsheets.",
    );
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Send project brief" })).toBeFocused();
    await page.keyboard.press("Enter");
    // A confirmed send opens the Thank-you page with the brief's reference.
    // Allow for a slow server: the form itself waits up to 15 s for a reply.
    await expect(page).toHaveURL(/\/thank-you\?ref=AID-[0-9A-Z]{4}-[0-9A-Z]{4}$/, {
      timeout: 15_000,
    });
    await expect(page.getByText("We received your project brief", { exact: true })).toBeVisible();
  });

  // Proves each of the first 25 tab stops on the homepage shows a focus ring of at least 2px.
  test("focus is always visible while tabbing through the homepage", async ({ page }) => {
    await page.goto("/");
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press("Tab");
      const visible = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        // Focus back on the page itself is not a tab stop to check.
        if (!el || el === document.body) return true;
        const r = el.getBoundingClientRect();
        // Stretched-link cards draw their ring on ::after, around the whole card.
        const ring = [getComputedStyle(el), getComputedStyle(el, "::after")].some(
          (s) => s.outlineStyle !== "none" && parseFloat(s.outlineWidth) >= 2,
        );
        // A ring on a zero-size element would not be seen, so require a real box too.
        return ring && r.width > 0 && r.height > 0;
      });
      expect(visible, `tab stop ${i + 1} has a visible focus ring`).toBe(true);
    }
  });
});

// Proves visitors who ask for reduced motion get no entrance animations, scroll reveals or parallax.
test("animations are disabled for reduced-motion users", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  // `?motion=1` asks for the scroll reveal; reduced motion must still win.
  await page.goto("/?motion=1");
  // The first-screen entrance (headline block and the order review excerpt) and any chart bars.
  const durations = await page.$$eval(
    ".animate-rise, .animate-grow, .animate-fade, .stage-stagger > *",
    (els) => els.map((el) => parseFloat(getComputedStyle(el).animationDuration) || 0),
  );
  // Make sure the selector found something, so the check below is not empty.
  expect(durations.length).toBeGreaterThan(0);
  for (const d of durations) expect(d).toBeLessThanOrEqual(0.01);
  // Nothing waits to be revealed, and nothing moves with the pointer or the scroll.
  await expect(page.locator("html")).not.toHaveClass(/\breveal-ready\b/);
  const moved = await page.$$eval("[data-parallax]", (els) =>
    els.map((el) => getComputedStyle(el).translate).filter((t) => t !== "none" && t !== "0px"),
  );
  expect(moved).toEqual([]);
});

// Proves every visible control on key phone pages is at least 44px tall, so it is easy to tap.
test("touch targets are at least 44px tall on phones", async ({ page }, info) => {
  test.skip(!["mobile", "iphone"].includes(info.project.name), "phone layouts");
  for (const route of ["/", "/contact", "/work/bookflow"]) {
    await page.goto(route);
    // Wait for entrance animations (the page fade-and-rise scales content slightly) to finish,
    // so sizes are measured at rest; endless decorative loops are ignored.
    await page.waitForFunction(() =>
      document
        .getAnimations()
        .every(
          (a) => a.playState !== "running" || a.effect?.getComputedTiming().iterations === Infinity,
        ),
    );
    // Collect a readable description of every visible control shorter than 44px.
    const small = await page.$$eval(
      "header a, header button, main button, main select, main input:not([type=hidden]):not([type=checkbox]):not([type=radio]), main textarea, main a[class*='min-h']",
      (els) =>
        els
          .filter((el) => {
            if (el.closest("[aria-hidden=true]")) return false; // e.g. the off-screen spam trap
            const r = el.getBoundingClientRect();
            return r.width > 0 && r.height > 0 && r.height < 44;
          })
          .map(
            (el) =>
              `${el.tagName} "${el.textContent?.trim().slice(0, 30)}" ${Math.round(el.getBoundingClientRect().height)}px`,
          ),
    );
    expect(small, route).toEqual([]);
  }
});
