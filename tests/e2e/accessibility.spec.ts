import { expect, test, type Page } from "@playwright/test";

/* Roadmap §10.3 / §11.1 accessibility checks beyond axe: zoom, text spacing, keyboard-only use,
 * reduced motion and touch targets. */

const publicRoutes = [
  "/",
  "/services",
  "/services/automation",
  "/work",
  "/work/retail-analytics",
  "/about",
  "/contact",
];

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test.describe("zoom and text spacing", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== "desktop", "checked once"));

  // 200% browser zoom on a 1440px window lays out at 720 CSS px.
  for (const route of publicRoutes) {
    test(`${route} reflows at 200% zoom without sideways scrolling`, async ({ page }) => {
      await page.setViewportSize({ width: 720, height: 450 });
      await page.goto(route);
      expect(await overflow(page)).toBeLessThanOrEqual(0);
      await expect(page.locator("h1")).toBeVisible();
    });
  }

  // WCAG 1.4.12: content must survive user text-spacing overrides.
  for (const route of ["/", "/contact", "/work/retail-analytics"]) {
    test(`${route} survives WCAG text-spacing overrides`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(route);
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
            return s.overflow === "hidden" && el.scrollHeight > el.clientHeight + 1;
          })
          .map((el) => el.textContent?.trim()),
      );
      expect(clipped).toEqual([]);
    });
  }
});

test.describe("keyboard only", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== "desktop", "checked once"));

  test("the contact form can be completed and sent without a mouse", async ({ page }, info) => {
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
    const success = page.getByText("Thank you — we received your project brief");
    await expect(success).toBeVisible();
  });

  test("focus is always visible while tabbing through the homepage", async ({ page }) => {
    await page.goto("/");
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press("Tab");
      const visible = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el || el === document.body) return true;
        const r = el.getBoundingClientRect();
        // Stretched-link cards draw their ring on ::after, around the whole card.
        const ring = [getComputedStyle(el), getComputedStyle(el, "::after")].some(
          (s) => s.outlineStyle !== "none" && parseFloat(s.outlineWidth) >= 2,
        );
        return ring && r.width > 0 && r.height > 0;
      });
      expect(visible, `tab stop ${i + 1} has a visible focus ring`).toBe(true);
    }
  });
});

test("animations are disabled for reduced-motion users", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  // `?motion=1` asks for the scroll reveal; reduced motion must still win.
  await page.goto("/?motion=1");
  // The first-screen entrance (headline block and the order review excerpt) and any chart bars.
  const durations = await page.$$eval(
    ".animate-rise, .animate-grow, .animate-fade, .stage-stagger > *",
    (els) => els.map((el) => parseFloat(getComputedStyle(el).animationDuration) || 0),
  );
  expect(durations.length).toBeGreaterThan(0);
  for (const d of durations) expect(d).toBeLessThanOrEqual(0.01);
  // Nothing waits to be revealed, and nothing moves with the pointer or the scroll.
  await expect(page.locator("html")).not.toHaveClass(/\breveal-ready\b/);
  const moved = await page.$$eval("[data-parallax]", (els) =>
    els.map((el) => getComputedStyle(el).translate).filter((t) => t !== "none" && t !== "0px"),
  );
  expect(moved).toEqual([]);
});

test("touch targets are at least 44px tall on phones", async ({ page }, info) => {
  test.skip(!["mobile", "iphone"].includes(info.project.name), "phone layouts");
  for (const route of ["/", "/contact", "/work/bookflow"]) {
    await page.goto(route);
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
