import { expect, test, type Locator } from "@playwright/test";

/*
 * Scroll reveal. Automated browsers skip it on a normal visit (so other suites test the settled
 * page); `?motion=1` turns it on here.
 */
const opacity = (l: Locator) => l.evaluate((el) => Number(getComputedStyle(el).opacity));

test.describe("scroll reveal", () => {
  test.beforeEach(({}, info) => {
    test.skip(!["desktop", "mobile"].includes(info.project.name), "behaviour runs on Chromium");
  });

  test("sections below the fold rise in when scrolled to", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await page.goto("/services/automation?motion=1");
    await expect(page.locator("html")).toHaveClass(/\breveal-live\b/);

    const card = page.locator('[data-reveal="stagger"]').last().locator("> *").first();
    expect(await opacity(card)).toBe(0);

    await card.scrollIntoViewIfNeeded();
    await expect.poll(() => opacity(card), { timeout: 3_000 }).toBe(1);
    expect(errors).toEqual([]);
  });

  test("never hides content with reduced motion or on a normal automated visit", async ({
    page,
  }) => {
    await page.goto("/services/automation");
    await expect(page.locator("html")).not.toHaveClass(/\breveal-ready\b/);

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/services/automation?motion=1");
    await expect(page.locator("html")).not.toHaveClass(/\breveal-ready\b/);
    const card = page.locator('[data-reveal="stagger"]').last().locator("> *").first();
    expect(await opacity(card)).toBe(1);
  });
});

/*
 * Phones and tablets start revealing what is on screen while the page is still loading, without
 * waiting for the app to hydrate (mobile brief Stage 8). The app's scripts are blocked here, so
 * only the <head> script runs. The 4 s fallback can also uncover sections, but without animating
 * them, so "has an animation" tells the two apart.
 */
test.describe("scroll reveal before hydration", () => {
  const animated = (l: Locator) => l.evaluate((el) => el.getAnimations().length > 0);

  test("starts for on-screen sections on phones, not on desktop", async ({ page }, info) => {
    test.skip(!["desktop", "mobile"].includes(info.project.name), "Chromium, both widths");
    await page.route(/\/_next\/static\/chunks\//, (route) => route.abort());
    await page.goto("/work?motion=1");
    await expect(page.locator("html")).toHaveClass(/\breveal-ready\b/);
    const first = page.locator("[data-reveal]").first();
    const below = page.locator('[data-reveal="stagger"]').last().locator("> *").first();

    if (info.project.name === "mobile") {
      await expect.poll(() => animated(first), { timeout: 3_000 }).toBe(true);
      await expect.poll(() => opacity(first), { timeout: 3_000 }).toBe(1);
      expect(await animated(below)).toBe(false);
    } else {
      await page.waitForTimeout(500);
      expect(await animated(first)).toBe(false);
    }
  });
});

/*
 * The homepage hero's endless decorative motion pauses while the hero is off screen (OffscreenPause)
 * and resumes when it comes back.
 */
test("hero animations pause off screen and resume on return", async ({ page }, info) => {
  test.skip(!["desktop", "mobile"].includes(info.project.name), "behaviour runs on Chromium");
  await page.goto("/");
  const state = () =>
    page.evaluate(() => {
      const hero = document.querySelector(".hero-stage")!;
      const loops = hero
        .getAnimations({ subtree: true })
        .filter((a) => a.effect?.getComputedTiming().iterations === Infinity);
      return {
        svg: Array.from(hero.querySelectorAll("svg")).some((s) => s.animationsPaused()),
        loops: loops.length > 0 && loops.every((a) => a.playState === "paused"),
      };
    });
  await expect.poll(state).toEqual({ svg: false, loops: false });

  await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
  await expect.poll(state).toEqual({ svg: true, loops: true });

  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await expect.poll(state).toEqual({ svg: false, loops: false });
});

test.describe("scroll reveal without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("everything is visible", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "one browser is enough");
    await page.goto("/services/automation?motion=1");
    const card = page.locator('[data-reveal="stagger"]').last().locator("> *").first();
    expect(await opacity(card)).toBe(1);
  });
});

/*
 * Route transitions (React <ViewTransition>, redesign brief: 250–450 ms). Records the animations
 * the browser runs on its view-transition pseudo-elements during a nav-link navigation.
 */
test.describe("page transitions", () => {
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== "desktop", "View Transitions behaviour, checked in Chromium");
  });

  const record = () => {
    const w = window as unknown as { __vt: string[][] };
    w.__vt = [];
    const start = document.startViewTransition?.bind(document);
    if (!start) return;
    document.startViewTransition = ((arg: Parameters<typeof start>[0]) => {
      const vt = start(arg);
      vt.ready.then(() => {
        w.__vt.push(
          document
            .getAnimations()
            .map((a) => a.effect as KeyframeEffect)
            .filter((e) => String(e.pseudoElement ?? "").startsWith("::view-transition"))
            .map((e) => {
              const t = e.getTiming();
              return `${e.pseudoElement} ${Number(t.duration) + Number(t.delay ?? 0)}`;
            }),
        );
      });
      return vt;
    }) as typeof document.startViewTransition;
  };

  const pageAnimations = async (page: import("@playwright/test").Page) =>
    (await page.evaluate(() => (window as unknown as { __vt: string[][] }).__vt)).flat();

  test("nav links cross-fade pages within 450 ms and move the current-page pill", async ({
    page,
  }) => {
    await page.addInitScript(record);
    await page.goto("/services");
    const nav = page.getByRole("banner");
    await nav.getByRole("link", { name: "Work", exact: true }).click();
    await expect(page).toHaveURL(/\/work$/);
    await expect(page.locator("h1:visible")).toHaveText("Sample workflows and research");
    await expect.poll(() => pageAnimations(page)).not.toEqual([]);

    const anims = await pageAnimations(page);
    const totals = anims
      .filter((a) => /view-transition-(old|new)\(_/.test(a))
      .map((a) => Number(a.split(" ").pop()));
    expect(totals.length).toBeGreaterThanOrEqual(2); // old page out, new page in
    for (const ms of totals) {
      expect(ms).toBeGreaterThan(0);
      expect(ms).toBeLessThanOrEqual(450);
    }
    // The nav pill (one element, never remounted) ends up behind the new page's link.
    const pill = await page.locator("nav.nav-glass span.nav-pill").boundingBox();
    const work = await nav.getByRole("link", { name: "Work", exact: true }).boundingBox();
    await expect
      .poll(async () => {
        const p = await page.locator("nav.nav-glass span.nav-pill").boundingBox();
        return Math.abs(p!.x - work!.x) < 2 && Math.abs(p!.width - work!.width) < 2;
      })
      .toBe(true);
    expect(pill).not.toBeNull();
    await expect(nav.getByRole("link", { name: "Work", exact: true })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  test("browser back and forward restore the right page", async ({ page }) => {
    await page.goto("/");
    const nav = page.getByRole("banner");
    await nav.getByRole("link", { name: "Services", exact: true }).click();
    await expect(page.locator("h1:visible")).toHaveText("Five ways we help your team work smarter");
    await nav.getByRole("link", { name: "About", exact: true }).click();
    await expect(page.locator("h1:visible")).toHaveText("AIDIS");
    await page.goBack();
    await expect(page).toHaveURL(/\/services$/);
    await expect(page.locator("h1:visible")).toHaveText("Five ways we help your team work smarter");
    await page.goBack();
    await expect(page.locator("h1:visible")).toHaveText(/Your Business\.\s*Smarter with AI\./);
    await page.goForward();
    await expect(page).toHaveURL(/\/services$/);
    await expect(nav.getByRole("link", { name: "Services", exact: true })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  test("reduced motion swaps pages without animating", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript(record);
    await page.goto("/services");
    await page.getByRole("banner").getByRole("link", { name: "About", exact: true }).click();
    await expect(page.locator("h1:visible")).toHaveText("AIDIS");
    for (const a of await pageAnimations(page)) expect(a.endsWith(" 0")).toBe(true);
  });
});
