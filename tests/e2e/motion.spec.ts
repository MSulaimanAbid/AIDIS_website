import { expect, test, type Locator, type Page } from "@playwright/test";

/*
 * Scroll reveal: one movement for the whole site, a fade and an 8px rise (450 ms; lists 60 ms
 * apart). Automated browsers skip it on a normal visit (so other suites test the settled page);
 * `?motion=1` turns it on here.
 */
const opacity = (l: Locator) => l.evaluate((el) => Number(getComputedStyle(el).opacity));
/** The element's own `translate`, as [x, y] in px ("none" is [0, 0]). */
const translate = (l: Locator) =>
  l.evaluate((el) => {
    const t = getComputedStyle(el).translate;
    return t === "none" ? [0, 0] : t.split(" ").map((v) => parseFloat(v) || 0);
  });

test.describe("scroll reveal", () => {
  test.beforeEach(({}, info) => {
    test.skip(!["desktop", "mobile"].includes(info.project.name), "behaviour runs on Chromium");
  });

  test("a section below the fold fades and rises in when scrolled to", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await page.goto("/services/automation?motion=1");
    await expect(page.locator("html")).toHaveClass(/\breveal-live\b/);

    // The closing row, at the end of a long page: waiting, 8px low and invisible.
    const closing = page.locator("[data-reveal]").last();
    expect(await opacity(closing)).toBe(0);
    expect(await translate(closing)).toEqual([0, 8]);

    await closing.scrollIntoViewIfNeeded();
    await expect.poll(() => opacity(closing), { timeout: 3_000 }).toBe(1);
    const timings = await closing.evaluate((el) =>
      el.getAnimations().map((a) => Number(a.effect?.getTiming().duration)),
    );
    expect(timings).toEqual([450]);
    expect(errors).toEqual([]);
  });

  test("list items rise in one after another, 60 ms apart", async ({ page }) => {
    await page.goto("/about?motion=1");
    await expect(page.locator("html")).toHaveClass(/\breveal-live\b/);
    // "How we work": three principles, far below the first screen.
    const list = page.locator('[data-reveal="stagger"]').last();
    const items = list.locator("> *");
    await expect(items).toHaveCount(3);
    expect(await opacity(items.first())).toBe(0);

    await list.scrollIntoViewIfNeeded();
    await expect.poll(() => opacity(items.last()), { timeout: 3_000 }).toBe(1);
    const delays = await items.evaluateAll((els) =>
      els.map((el) => Number(el.getAnimations()[0]?.effect?.getTiming().delay)),
    );
    expect(delays).toEqual([0, 60, 120]);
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
 * The reveal has one kind since the Dec 2026 redesign: `data-reveal` (the element) or
 * `data-reveal="stagger"` (its children). The masked heading lines, sideways slides and image
 * clip-and-zoom reveals are gone.
 */
test("every reveal on the site is the one fade and rise", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "markup, checked once");
  for (const path of [
    "/",
    "/services",
    "/services/automation",
    "/work",
    "/work/bookflow",
    "/about",
  ]) {
    await page.goto(path);
    const kinds = await page
      .locator("[data-reveal]")
      .evaluateAll((els) => [...new Set(els.map((el) => el.getAttribute("data-reveal")))].sort());
    expect(
      kinds.every((k) => k === "" || k === "stagger"),
      `${path}: ${kinds.join(", ")}`,
    ).toBe(true);
    await expect(page.locator("[data-reveal-line], .reveal-line"), path).toHaveCount(0);
  }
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
    // /about: its second section starts inside the first phone screen.
    await page.goto("/about?motion=1");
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
 * Nothing on the homepage loops (the drifting glows, breathing and travelling dots and the SMIL
 * dot network were removed in the Dec 2026 redesign): once the first screen has settled and the
 * page has been scrolled through, no animation repeats forever.
 */
test("the homepage runs no endless animations", async ({ page }, info) => {
  test.skip(!["desktop", "mobile"].includes(info.project.name), "behaviour runs on Chromium");
  await page.goto("/?motion=1");
  await page.waitForLoadState("load");
  await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
  await page.waitForTimeout(700);
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForTimeout(300);

  const endless = await page.evaluate(() =>
    document
      .getAnimations()
      .filter((a) => a.effect?.getComputedTiming().iterations === Infinity)
      .map((a) => {
        const effect = a.effect as KeyframeEffect | null;
        const target = effect?.target;
        const name = (a as CSSAnimation).animationName ?? a.id;
        return `${target?.tagName ?? "?"}.${target?.getAttribute("class") ?? ""}${effect?.pseudoElement ?? ""} ${name}`;
      }),
  );
  expect(endless).toEqual([]);
  // SMIL timelines are not in getAnimations(); none are left either.
  await expect(
    page.locator("svg animate, svg animateMotion, svg animateTransform, svg set"),
  ).toHaveCount(0);
});

test.describe("scroll reveal without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("everything is visible", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "one browser is enough");
    await page.goto("/services/automation?motion=1");
    const card = page.locator('[data-reveal="stagger"]').last().locator("> *").first();
    expect(await opacity(card)).toBe(1);
    expect(await opacity(page.locator("[data-reveal]").last())).toBe(1);
  });
});

/*
 * Header navigation from 768px (unslop redesign, Dec 2026): Home / About / Services / Work inline,
 * no capsule and no sliding pill. The current section carries aria-current="page" and the
 * signature 2px lavender marker bar under its label (a ::before that is only opaque on the current
 * link); on /contact the contact action is the current item instead.
 */
test.describe("current page marker", () => {
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== "desktop", "header bar behaviour, checked in Chromium");
  });

  /** Each header nav link as "label aria-current marker-opacity", e.g. "Work page 1". */
  const markers = (page: Page) =>
    page
      .getByRole("banner")
      .getByRole("navigation", { name: "Main" })
      .getByRole("link")
      .evaluateAll((links) =>
        links.map(
          (a) =>
            `${a.textContent?.trim()} ${a.getAttribute("aria-current") ?? "-"} ${Number(getComputedStyle(a, "::before").opacity)}`,
        ),
      );

  test("only the current link shows the marker bar, and it moves with navigation", async ({
    page,
  }) => {
    await page.goto("/services");
    await expect
      .poll(() => markers(page))
      .toEqual(["Home - 0", "About - 0", "Services page 1", "Work - 0"]);

    // A 2px lavender bar, drawn for real (not just a colour change on the label).
    const bar = await page
      .getByRole("banner")
      .getByRole("link", { name: "Services", exact: true })
      .evaluate((a) => {
        const s = getComputedStyle(a, "::before");
        return { content: s.content, height: s.height, colour: s.backgroundColor };
      });
    expect(bar.content).not.toBe("none");
    expect(bar.height).toBe("2px");
    expect(bar.colour).toBe("rgb(185, 154, 255)"); // #B99AFF

    const header = page.getByRole("banner");
    await header.getByRole("link", { name: "Work", exact: true }).click();
    await expect(page).toHaveURL(/\/work$/);
    await expect
      .poll(() => markers(page))
      .toEqual(["Home - 0", "About - 0", "Services - 0", "Work page 1"]);

    await header.getByRole("link", { name: "Home", exact: true }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect
      .poll(() => markers(page))
      .toEqual(["Home page 1", "About - 0", "Services - 0", "Work - 0"]);

    // On /contact the header's contact action is the current item; no nav link is.
    const cta = header.getByRole("link", { name: "Discuss a project" });
    await expect(cta).not.toHaveAttribute("aria-current");
    await cta.click();
    await expect(page).toHaveURL(/\/contact$/);
    await expect(cta).toHaveAttribute("aria-current", "page");
    await expect
      .poll(() => markers(page))
      .toEqual(["Home - 0", "About - 0", "Services - 0", "Work - 0"]);
  });

  test("sub-pages mark their section", async ({ page }) => {
    for (const [path, expected] of [
      ["/about", ["Home - 0", "About page 1", "Services - 0", "Work - 0"]],
      ["/services/ai", ["Home - 0", "About - 0", "Services page 1", "Work - 0"]],
      ["/work/bookflow", ["Home - 0", "About - 0", "Services - 0", "Work page 1"]],
      ["/privacy", ["Home - 0", "About - 0", "Services - 0", "Work - 0"]],
    ] as const) {
      await page.goto(path);
      await expect.poll(() => markers(page), { message: path }).toEqual(expected);
    }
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

  const pageAnimations = async (page: Page) =>
    (await page.evaluate(() => (window as unknown as { __vt: string[][] }).__vt)).flat();

  test("nav links cross-fade pages within 450 ms", async ({ page }) => {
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
    await expect(nav.getByRole("link", { name: "Work", exact: true })).toHaveAttribute(
      "aria-current",
      "page",
    );
    // The sliding pill is gone: nothing in the header animates its position between links.
    await expect(page.locator(".nav-pill, .nav-glass")).toHaveCount(0);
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
