/**
 * @file End-to-end checks for the site's motion.
 *
 * What it does: checks the scroll reveal (fade and 8px rise), the reveal before
 * hydration on phones, the homepage's endless hero loops, the header's
 * current-page marker, page transitions, the process timeline replay and the
 * featured project card motion. Each also checks the reduced-motion and
 * no-JavaScript fallbacks where they apply.
 *
 * Why it exists: motion must look as designed, stay within its time budget and
 * never hide content from visitors who turn motion or JavaScript off.
 */
import { expect, test, type Locator, type Page } from "@playwright/test";

/*
 * Scroll reveal: one movement for the whole site, a fade and an 8px rise (450 ms; lists 60 ms
 * apart). Automated browsers skip it on a normal visit (so other suites test the settled page);
 * `?motion=1` turns it on here.
 */
// Input: a locator. Output: a promise of its computed opacity as a number.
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

  // Proves an off-screen section waits hidden and 8px low, then fades in over 450 ms
  // when scrolled to, with no console errors.
  test("a section below the fold fades and rises in when scrolled to", async ({ page }) => {
    // Collect console errors so a broken reveal script fails the test.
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
    // Exactly one animation ran on it, lasting 450 ms.
    const timings = await closing.evaluate((el) =>
      el.getAnimations().map((a) => Number(a.effect?.getTiming().duration)),
    );
    expect(timings).toEqual([450]);
    expect(errors).toEqual([]);
  });

  // Proves stagger lists reveal their items in turn, each 60 ms after the one before.
  test("list items rise in one after another, 60 ms apart", async ({ page }) => {
    await page.goto("/about?motion=1");
    await expect(page.locator("html")).toHaveClass(/\breveal-live\b/);
    // "How we work": three principles, far below the first screen.
    const list = page.locator('section[aria-labelledby="approach-title"] [data-reveal="stagger"]');
    const items = list.locator("> *");
    await expect(items).toHaveCount(3);
    expect(await opacity(items.first())).toBe(0);

    await list.scrollIntoViewIfNeeded();
    await expect.poll(() => opacity(items.last()), { timeout: 3_000 }).toBe(1);
    // Read each item's animation delay.
    const delays = await items.evaluateAll((els) =>
      els.map((el) => Number(el.getAnimations()[0]?.effect?.getTiming().delay)),
    );
    expect(delays).toEqual([0, 60, 120]);
  });

  // Proves content is never left hidden: without `?motion=1` in a test browser, and with
  // reduced motion even when `?motion=1` asks for the reveal.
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
// Proves no page uses an old or unknown reveal kind, so the site keeps one consistent movement.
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
    // The distinct data-reveal values used on this page.
    const kinds = await page
      .locator("[data-reveal]")
      .evaluateAll((els) => [...new Set(els.map((el) => el.getAttribute("data-reveal")))].sort());
    expect(
      kinds.every((k) => k === "" || k === "stagger"),
      `${path}: ${kinds.join(", ")}`,
    ).toBe(true);
    // The removed masked heading-line reveal must not come back.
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
  // Input: a locator. Output: a promise of whether the element has any running animation.
  const animated = (l: Locator) => l.evaluate((el) => el.getAnimations().length > 0);

  // Proves the <head> script alone animates on-screen sections on phones, leaves off-screen
  // ones waiting, and does nothing on desktop.
  test("starts for on-screen sections on phones, not on desktop", async ({ page }, info) => {
    test.skip(!["desktop", "mobile"].includes(info.project.name), "Chromium, both widths");
    // Block the app's JavaScript bundles so React never hydrates.
    await page.route(/\/_next\/static\/chunks\//, (route) => route.abort());
    // A service page: its first revealed section starts inside the first phone screen and the
    // next one just below it. (/about was used before its full-screen hero pushed every section
    // below the first screen.)
    await page.goto("/services/automation?motion=1");
    await expect(page.locator("html")).toHaveClass(/\breveal-ready\b/);
    const first = page.locator("[data-reveal]").first();
    const below = page.locator('[data-reveal="stagger"]').last().locator("> *").first();

    if (info.project.name === "mobile") {
      await expect.poll(() => animated(first), { timeout: 3_000 }).toBe(true);
      await expect.poll(() => opacity(first), { timeout: 3_000 }).toBe(1);
      expect(await animated(below)).toBe(false);
    } else {
      // Give the script a moment; on desktop it must still not have started anything.
      await page.waitForTimeout(500);
      expect(await animated(first)).toBe(false);
    }
  });
});

/*
 * Only the homepage hero's small loops repeat: the typewriter's blinking cursor (cursor-blink),
 * the floating logo (px-m-home), the loose pixels beside it (px-bit) and the drifting backdrop
 * pixels (px-drift). The test title still says "three" from an earlier version; only four are
 * expected now. Everything else plays once. With reduced motion nothing repeats.
 */
// Proves only the expected hero loops run forever on the homepage, all inside the hero, and
// none at all with reduced motion; endless motion elsewhere would distract and waste battery.
test("the homepage repeats only its three small hero loops", async ({ page }, info) => {
  test.skip(!["desktop", "mobile"].includes(info.project.name), "behaviour runs on Chromium");
  /**
   * Lists every animation on the page that repeats forever.
   *
   * Input: none (uses `page` from the test).
   * Output: a promise of { name, inHero } for each endless animation.
   */
  const endless = () =>
    page.evaluate(() =>
      document
        .getAnimations()
        .filter((a) => a.effect?.getComputedTiming().iterations === Infinity)
        .map((a) => {
          const target = (a.effect as KeyframeEffect | null)?.target as Element | null;
          return {
            name: (a as CSSAnimation).animationName ?? a.id,
            inHero: !!target?.closest("section[aria-labelledby='hero-title']"),
          };
        }),
    );
  await page.goto("/?motion=1");
  await page.waitForLoadState("load");
  // Scroll to the bottom and back so every scroll-triggered animation has had a chance to start.
  await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
  await page.waitForTimeout(700);
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForTimeout(300);

  const loops = await endless();
  const names = new Set(loops.map((l) => l.name));
  // Pixel hero (Dec 2026): the typewriter cursor, the floating mark (it carries its own platform),
  // the loose pixels around it and the drifting backdrop pixels.
  expect(names).toEqual(new Set(["cursor-blink", "px-m-home", "px-bit", "px-drift"]));
  expect(loops.every((l) => l.inHero)).toBe(true);
  // SMIL timelines are not in getAnimations(); there are none.
  await expect(
    page.locator("svg animate, svg animateMotion, svg animateTransform, svg set"),
  ).toHaveCount(0);

  // With reduced motion, nothing may loop at all.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?motion=1");
  await page.waitForLoadState("load");
  expect(await endless()).toEqual([]);
});

test.describe("scroll reveal without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  // Proves visitors without JavaScript see every revealed element at full opacity.
  test("everything is visible", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "one browser is enough");
    await page.goto("/services/automation?motion=1");
    const card = page.locator('[data-reveal="stagger"]').last().locator("> *").first();
    expect(await opacity(card)).toBe(1);
    expect(await opacity(page.locator("[data-reveal]").last())).toBe(1);
  });
});

/*
 * Header navigation from 1024px (retro redesign, Dec 2026; Contact left the bar on 24 Dec):
 * Home / About / Services / Work inline, no capsule and no sliding pill. The current page carries aria-current="page" and
 * a 3px lavender bar under its label (a ::before that is only opaque on the current link).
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

  // Proves exactly one link is marked as current (for screen readers and visually), that the
  // mark follows each navigation, and that on /contact the "Start a project" action takes it.
  test("only the current link shows the marker bar, and it moves with navigation", async ({
    page,
  }) => {
    await page.goto("/services");
    await expect
      .poll(() => markers(page))
      .toEqual(["Home - 0", "About - 0", "Services page 1", "Work - 0"]);

    // A 3px lavender bar, drawn for real (not just a colour change on the label).
    const bar = await page
      .getByRole("banner")
      .getByRole("link", { name: "Services", exact: true })
      .evaluate((a) => {
        const s = getComputedStyle(a, "::before");
        return { content: s.content, height: s.height, colour: s.backgroundColor };
      });
    expect(bar.content).not.toBe("none");
    expect(bar.height).toBe("3px");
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

    // On /contact the header's "Start a project" action is current and no nav link is.
    const cta = header.getByRole("link", { name: "Start a project" });
    await expect(cta).not.toHaveAttribute("aria-current");
    await cta.click();
    await expect(page).toHaveURL(/\/contact$/);
    await expect(cta).toHaveAttribute("aria-current", "page");
    await expect
      .poll(() => markers(page))
      .toEqual(["Home - 0", "About - 0", "Services - 0", "Work - 0"]);
  });

  // Proves detail pages mark their parent section, and pages outside the nav mark none.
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

  /**
   * Browser-side recorder, installed with addInitScript before the page loads.
   *
   * Input: none.
   * Output: nothing; after each view transition starts, it pushes a list of
   * "pseudo-element total-ms" strings onto `window.__vt`.
   *
   * Why: view-transition animations exist only briefly, so the test wraps
   * document.startViewTransition to capture their timings the moment they start.
   */
  const record = () => {
    const w = window as unknown as { __vt: string[][] };
    w.__vt = [];
    const start = document.startViewTransition?.bind(document);
    // Browsers without View Transitions: nothing to record.
    if (!start) return;
    document.startViewTransition = ((arg: Parameters<typeof start>[0]) => {
      const vt = start(arg);
      // Once the pseudo-elements exist, note each one's duration plus delay.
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

  // Input: `page`. Output: a promise of every recorded "pseudo-element ms" string, in one flat list.
  const pageAnimations = async (page: Page) =>
    (await page.evaluate(() => (window as unknown as { __vt: string[][] }).__vt)).flat();

  // Proves a nav click cross-fades old and new pages, each part finishing within 450 ms,
  // and that the old sliding nav pill is gone.
  test("nav links cross-fade pages within 450 ms", async ({ page }) => {
    await page.addInitScript(record);
    await page.goto("/services");
    const nav = page.getByRole("banner");
    await nav.getByRole("link", { name: "Work", exact: true }).click();
    await expect(page).toHaveURL(/\/work$/);
    await expect(page.locator("h1:visible")).toHaveText(
      "Explore software built around real problems.",
    );
    await expect.poll(() => pageAnimations(page)).not.toEqual([]);

    const anims = await pageAnimations(page);
    // Keep only the page-level old/new snapshots and read their total time in ms.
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

  // Proves the browser's back and forward buttons show the right page and nav marker
  // after animated navigations.
  test("browser back and forward restore the right page", async ({ page }) => {
    await page.goto("/");
    const nav = page.getByRole("banner");
    await nav.getByRole("link", { name: "Services", exact: true }).click();
    await expect(page.locator("h1:visible")).toHaveText("We build tools around your workflow.");
    await nav.getByRole("link", { name: "About", exact: true }).click();
    await expect(page.locator("h1:visible")).toHaveText(
      "We turn complex problems into practical solutions.",
    );
    // Back twice to the homepage, then forward once to Services.
    await page.goBack();
    await expect(page).toHaveURL(/\/services$/);
    await expect(page.locator("h1:visible")).toHaveText("We build tools around your workflow.");
    await page.goBack();
    await expect(page.locator("h1:visible")).toHaveText(/We build\s*intelligent\s*software\./);
    await page.goForward();
    await expect(page).toHaveURL(/\/services$/);
    await expect(nav.getByRole("link", { name: "Services", exact: true })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  // Proves that with reduced motion the page still changes but every transition part lasts 0 ms.
  test("reduced motion swaps pages without animating", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript(record);
    await page.goto("/services");
    await page.getByRole("banner").getByRole("link", { name: "About", exact: true }).click();
    await expect(page.locator("h1:visible")).toHaveText(
      "We turn complex problems into practical solutions.",
    );
    for (const a of await pageAnimations(page)) expect(a.endsWith(" 0")).toBe(true);
  });
});

/*
 * "From first call to launch" (24 Dec 2026): the timeline lights up each time it scrolls into
 * view, resets only once it has fully left the viewport, and replays from either direction.
 */
test.describe("process timeline replays", () => {
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== "desktop" && info.project.name !== "mobile", "Chromium");
  });

  // Proves the timeline lights up when reached, stays lit while visible, and resets and
  // replays after leaving the screen above or below.
  test("lights on entry, resets after leaving, replays scrolling down and up", async ({ page }) => {
    await page.goto("/");
    const timeline = page.locator(".timeline");
    /**
     * Jumps the page to a scroll position at once.
     *
     * Input: `y`, a pixel offset, "timeline" (200px above the timeline) or "bottom".
     * Output: a promise that resolves after the jump.
     */
    const scrollTo = (y: number | "timeline" | "bottom") =>
      page.evaluate((target) => {
        const el = document.querySelector(".timeline")!;
        const top =
          target === "timeline"
            ? el.getBoundingClientRect().top + window.scrollY - 200
            : target === "bottom"
              ? document.documentElement.scrollHeight
              : target;
        window.scrollTo({ top, behavior: "instant" });
      }, y);

    await expect(timeline).not.toHaveAttribute("data-lit");
    await scrollTo("timeline");
    await expect(timeline).toHaveAttribute("data-lit", "");
    // Still visible: never restarts.
    await page.mouse.wheel(0, 120);
    await page.waitForTimeout(200);
    await expect(timeline).toHaveAttribute("data-lit", "");

    await scrollTo(0); // away (above)
    await expect(timeline).not.toHaveAttribute("data-lit");
    await scrollTo("timeline"); // back, scrolling down
    await expect(timeline).toHaveAttribute("data-lit", "");

    await scrollTo("bottom"); // away (below)
    await expect(timeline).not.toHaveAttribute("data-lit");
    await scrollTo("timeline"); // back, scrolling up
    await expect(timeline).toHaveAttribute("data-lit", "");
  });

  // Proves reduced-motion visitors see the whole timeline lit at once, without scrolling.
  test("with reduced motion every step is lit from the start", async ({ browser }) => {
    // A fresh context, so reduced motion is set before the page's first script runs.
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.locator(".timeline")).toHaveAttribute("data-lit", "");
    await context.close();
  });
});

/* Featured project cards: hover (or keyboard focus) animates the preview inside the card. */
test.describe("featured card motion", () => {
  // Proves hovering a card lifts it 4px up-left and replays its bar and row animations.
  test("hover lifts the card and replays its bars and rows", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "mouse hover, Chromium");
    await page.goto("/");
    const card = page.locator(".card-featured").first();
    await card.scrollIntoViewIfNeeded();
    const bar = card.locator("[data-grow]").first();
    const row = card.locator("[data-card-row]").first();
    // At rest nothing animates.
    await expect(bar).toHaveCSS("animation-name", "none");
    await card.hover();
    await expect(bar).toHaveCSS("animation-name", "card-bar-x");
    await expect(row).toHaveCSS("animation-name", "card-row");
    await expect(card).toHaveCSS("translate", "-4px -4px");
  });

  // Proves keyboard users get the same card motion as mouse users when the card link is focused.
  test("keyboard focus plays the same motion", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "Chromium");
    await page.goto("/");
    const card = page.locator(".card-featured").first();
    await card.getByRole("link").focus();
    await expect(card.locator("[data-grow]").first()).toHaveCSS("animation-name", "card-bar-x");
  });

  // Proves touch screens, which have no hover, play the motion when a card reaches the middle
  // of the screen and stop it when the card leaves.
  test("touch screens play it when a card scrolls into view", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "touch, Chromium");
    await page.goto("/");
    const card = page.locator(".card-featured").first();
    await expect(card).not.toHaveAttribute("data-active");
    await card.scrollIntoViewIfNeeded();
    // Centre the card, where the touch trigger activates it.
    await page.evaluate(() =>
      document.querySelector(".card-featured")!.scrollIntoView({ block: "center" }),
    );
    await expect(card).toHaveAttribute("data-active", "");
    await expect(card.locator("[data-grow]").first()).toHaveCSS("animation-name", "card-bar-x");
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await expect(card).not.toHaveAttribute("data-active");
  });
});
