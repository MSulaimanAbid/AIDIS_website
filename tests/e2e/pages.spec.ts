/**
 * @file End-to-end checks for every public page.
 *
 * What it does: loads each route and checks its structure, links, axe results
 * and reflow; then checks the service, work, about and contact pages in
 * detail, the interactive demos, the contact cards and form (with and
 * without JavaScript), the favicon, the full-screen pixel heroes and the
 * hero-to-page journey through the site.
 *
 * Why it exists: these tests lock in the agreed content and behaviour of each
 * page, so a later change cannot silently break a page, a link or a demo.
 */
import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Every public page; each must load, pass axe and contain all internal links that are checked.
const routes = [
  "/",
  "/services",
  "/services/ai",
  "/services/software",
  "/services/web",
  "/services/analytics",
  "/services/automation",
  "/work",
  "/work/scenthunt",
  "/work/bookflow",
  "/work/retail-analytics",
  "/about",
  "/contact",
  "/privacy",
];

/** Phone projects: below 640px, where the card rail hides its arrow buttons. */
const isCompactProject = (name: string) => name === "mobile" || name === "iphone";
// Input: a project name. Output: none; skips the current test unless it runs on desktop.
const desktopOnly = (name: string) => test.skip(name !== "desktop", "behaviour, not layout");

/**
 * Runs axe with the WCAG A/AA rule sets on the current page.
 *
 * Input: `page`, a loaded Playwright page.
 * Output: a promise of "rule: help (count)" strings, one per violation (empty when clean).
 *
 * Why: short strings make a failing test show exactly which rules broke.
 */
async function axe(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  return results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`);
}

test.describe("public routes", () => {
  for (const route of routes) {
    // Proves the page loads (200), has exactly one H1, no sideways scroll and no axe violations.
    test(`${route} renders with one H1, no overflow and no axe violations`, async ({ page }) => {
      // Reduced motion, so axe sees the settled page and not elements mid-animation.
      await page.emulateMedia({ reducedMotion: "reduce" });
      const res = await page.goto(route);
      expect(res?.status()).toBe(200);
      await expect(page.locator("h1")).toHaveCount(1);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
      expect(await axe(page)).toEqual([]);
    });
  }

  // Proves no internal link on any public page leads to a missing page.
  test("every internal link resolves", async ({ page, request }, info) => {
    desktopOnly(info.project.name);
    // Collect every unique internal link target (without its #fragment) across all pages.
    const hrefs = new Set<string>();
    for (const route of routes) {
      await page.goto(route);
      for (const href of await page
        .locator("a[href^='/']")
        .evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).getAttribute("href")!))) {
        hrefs.add(href.split("#")[0] || "/");
      }
    }
    for (const href of hrefs) {
      const res = await request.get(href);
      expect(res.status(), href).toBe(200);
    }
  });

  // Proves every email link uses the one studio address, so no visitor writes to a wrong one.
  test("every mailto link targets the studio address", async ({ page }, info) => {
    desktopOnly(info.project.name);
    for (const route of ["/", "/contact", "/privacy"]) {
      await page.goto(route);
      const hrefs = await page
        .locator("a[href^='mailto:']")
        .evaluateAll((as) => as.map((a) => a.getAttribute("href")));
      expect(hrefs.length, route).toBeGreaterThan(0);
      for (const href of hrefs) expect(href).toBe("mailto:aidataintelligencestudio@gmail.com");
    }
  });

  // Proves the pages with the most content still fit a 320px-wide phone.
  test("320px reflow on the busiest pages", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    for (const route of ["/", "/work/retail-analytics", "/contact"]) {
      await page.goto(route);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, route).toBeLessThanOrEqual(0);
    }
  });
});

/*
 * The five services link to their pages from the homepage's "What we do" cards (by name) and from
 * the /services listing ("Learn more about …").
 */
test.describe("service links", () => {
  const lists = [
    ["/", "#services", ""],
    ["/services", "#catalog", "Learn more about "],
  ] as const;
  for (const [start, list, prefix] of lists) {
    // Proves each service name in the list links to and opens the right service page.
    test(`on ${start}, each service name links to its own service page`, async ({ page }) => {
      test.setTimeout(60_000); // five page journeys in one test
      const pages: [string, string][] = [
        ["AI Development", "/services/ai"],
        ["Custom Software Development", "/services/software"],
        ["Web Development", "/services/web"],
        ["Data Analytics", "/services/analytics"],
        ["Automation", "/services/automation"],
      ];
      for (const [name, path] of pages) {
        await page.goto(start);
        const link = page.locator(list).getByRole("link", { name: prefix + name, exact: true });
        await expect(link).toHaveAttribute("href", path);
        await link.click();
        // Client navigation can take several seconds when every browser runs at once.
        await expect(page).toHaveURL(new RegExp(`${path}$`), { timeout: 15_000 });
        await expect(page.locator("h1:visible")).toHaveText(name, { timeout: 15_000 });
      }
    });
  }
});

test.describe("page structure", () => {
  // Proves service pages show a breadcrumb back to /services and no longer show the old counter pill.
  test("service pages show where they sit with a breadcrumb", async ({ page }, info) => {
    desktopOnly(info.project.name);
    for (const [path, title] of [
      ["/services/ai", "AI Development"],
      ["/services/automation", "Automation"],
    ] as const) {
      await page.goto(path);
      const hero = page.locator("section[aria-labelledby='page-title']");
      const crumb = hero.getByRole("navigation", { name: "Breadcrumb" });
      await expect(crumb.getByRole("link", { name: "Services", exact: true })).toHaveAttribute(
        "href",
        "/services",
      );
      await expect(crumb).toContainText(title);
      await expect(hero.locator("h1")).toHaveText(title);
      // The "Service 1 of 5" counter pill is gone.
      await expect(page.getByRole("main")).not.toContainText(/Service \d of 5/);
    }
  });

  // [slug, title, related service name, service slug, demo heading id] for each project page.
  const projectPages = [
    ["scenthunt", "ScentHunt", "AI Development", "ai", "scenthunt-demo-title"],
    ["bookflow", "BookFlow", "Custom Software Development", "software", "bookflow-demo-title"],
    ["retail-analytics", "Retail analytics", "Data Analytics", "analytics", "retail-demo-title"],
  ] as const;
  for (const [slug, title, service, serviceSlug, demoTitle] of projectPages) {
    // Proves each project page shows a hero with breadcrumb and fictional-data labels, then the demo,
    // "How it works" and a call to action, in that order; and that "Try the prototype" jumps to the demo.
    test(`/work/${slug}: an interface preview, then the live demo, then how it works`, async ({
      page,
    }) => {
      await page.goto(`/work/${slug}`);
      const hero = page.locator("section[aria-labelledby='page-title']");
      await expect(hero.locator("h1")).toHaveText(title);
      const crumb = hero.getByRole("navigation", { name: "Breadcrumb" });
      await expect(crumb.getByRole("link", { name: "Work", exact: true })).toHaveAttribute(
        "href",
        "/work",
      );
      // The project itself is the current crumb; its service is linked under "How it works".
      await expect(crumb.locator("[aria-current=page]")).toHaveText(title);
      await expect(crumb).not.toContainText(service);
      await expect(hero).toContainText("Interactive prototype · fictional data");
      // The first screen shows the interface preview, labelled as fictional data.
      await expect(hero.locator("figure figcaption")).toHaveText(
        "Interface preview · fictional data",
      );

      // Main's top-level sections, in order.
      const sections = await page.locator("main").evaluate((main) =>
        Array.from(main.querySelectorAll("section"))
          .filter((s) => !s.parentElement?.closest("section"))
          .map((s) => s.id || s.getAttribute("aria-labelledby")),
      );
      expect(sections).toEqual(["page-title", "demo", "about-project-title", "project-cta-title"]);
      await expect(page.locator(`#demo section[aria-labelledby='${demoTitle}']`)).toHaveCount(1);
      await expect(page.locator("#about-project-title")).toHaveText("How it works");
      const about = page.locator("section[aria-labelledby='about-project-title']");
      await expect(about.getByRole("heading", { level: 3 })).toHaveText([
        "The problem",
        "Solution and functionality",
      ]);
      await expect(about.locator("dt")).toHaveText([
        "Limitations",
        "Built with",
        "Related service",
      ]);
      await expect(about.getByRole("link", { name: service, exact: true })).toHaveAttribute(
        "href",
        `/services/${serviceSlug}`,
      );

      // "Try the prototype" jumps straight to it.
      await hero.getByRole("link", { name: "Try the prototype" }).click();
      await expect(page).toHaveURL(/#demo$/);
      await expect(page.locator(`#${demoTitle}`)).toBeInViewport();
    });
  }
});

/*
 * Multi-page correction (24 Dec 2026): every dedicated page carries its full content, and the
 * homepage only previews it.
 */
test.describe("dedicated pages", () => {
  // Input: `page`. Output: a promise of the ids (or aria-labelledby) of main's top-level sections, in order.
  const topSections = (page: import("@playwright/test").Page) =>
    page.locator("main").evaluate((main) =>
      Array.from(main.querySelectorAll("section"))
        .filter((s) => !s.parentElement?.closest("section"))
        .map((s) => s.id || s.getAttribute("aria-labelledby")),
    );

  // Proves /services has its sections in order, a hero without a service list, five complete
  // catalogue entries that open their pages, and a link to /contact.
  test("/services: hero, the numbered list, the full catalogue, the paid pilot and a call to action", async ({
    page,
  }) => {
    await page.goto("/services");
    expect(await topSections(page)).toEqual([
      "page-title",
      "services-list",
      "catalog",
      "how-we-work",
      "services-cta-title",
    ]);
    // A focused first screen: no service listing inside the hero.
    await expect(
      page.locator("section[aria-labelledby='page-title'] a[href^='/services/']"),
    ).toHaveCount(0);
    const catalog = page.locator("section[aria-labelledby='catalog-title'] > div > ol > li");
    await expect(catalog).toHaveCount(5);
    for (const [i, slug] of ["ai", "software", "web", "analytics", "automation"].entries()) {
      const item = catalog.nth(i);
      await expect(item.getByText("Problem it solves.")).toBeVisible();
      await expect(item.getByText("What we build")).toBeVisible();
      await expect(item.locator(`a[href='/services/${slug}']`)).toHaveCount(1);
    }
    // Each listing opens its own detail page.
    await catalog.nth(3).getByRole("link", { name: "Learn more about Data Analytics" }).click();
    await expect(page).toHaveURL(/\/services\/analytics$/, { timeout: 15_000 });
    await expect(page.locator("h1:visible")).toHaveText("Data Analytics", { timeout: 15_000 });
    await page.goBack();
    await expect(
      page.locator("section[aria-labelledby='services-cta-title'] a[href='/contact']"),
    ).toHaveCount(1);
  });

  // Proves the catalogue rows zig-zag (image right, then left) on wide screens and stack image
  // above text on phones.
  test("/services catalogue alternates image and text sides; phones stack image first", async ({
    page,
  }, info) => {
    await page.goto("/services");
    const rows = page.locator("#catalog > div > ol > li");
    await expect(rows).toHaveCount(5);
    // Phones stack each row instead of placing image and text side by side.
    const stacked = info.project.name === "mobile" || info.project.name === "iphone";
    for (let i = 0; i < 5; i++) {
      const row = rows.nth(i);
      const image = (await row.locator(".window").boundingBox())!;
      const text = (await row.locator("h3").boundingBox())!;
      // Phones: image above text. Wider: even rows have the image on the right, odd rows on the left.
      if (stacked) {
        expect(image.y + image.height, `row ${i + 1}: image above text`).toBeLessThanOrEqual(
          text.y,
        );
      } else if (i % 2 === 0) {
        expect(image.x, `row ${i + 1}: image right`).toBeGreaterThan(text.x + text.width - 1);
      } else {
        expect(image.x + image.width, `row ${i + 1}: image left`).toBeLessThanOrEqual(text.x + 1);
      }
    }
    // Image sizes stay consistent: rows on the same side share one size.
    const sizes = await rows
      .locator(".window")
      .evaluateAll((els) =>
        els.map(
          (e) =>
            `${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`,
        ),
      );
    // Each side (even or odd rows) may have one size, so at most two distinct sizes in total.
    if (!stacked) expect(new Set(sizes.map((s, i) => `${i % 2}:${s}`)).size).toBeLessThanOrEqual(2);
  });

  // Proves each catalogue preview casts its shadow away from the text and lifts with its
  // bar animation on hover.
  test("/services previews: shadow on the outer side, and hover animates them", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "desktop", "mouse hover, Chromium");
    await page.goto("/services");
    const previews = page.locator("#catalog .preview-hover");
    await expect(previews).toHaveCount(5);
    // Image right: shadow to the right. Image left (2nd, 4th): mirrored to the left.
    await expect(previews.nth(0)).toHaveCSS("box-shadow", /6px 6px 0px 0px$/);
    await expect(previews.nth(1)).toHaveCSS("box-shadow", /-6px 6px 0px 0px$/);
    await expect(previews.nth(3)).toHaveCSS("box-shadow", /-6px 6px 0px 0px$/);

    const right = previews.nth(0);
    await right.scrollIntoViewIfNeeded();
    await right.hover();
    await expect(right).toHaveCSS("translate", "-4px -4px");
    await expect(right.locator("[data-grow]").first()).toHaveCSS("animation-name", "card-bar-x");

    const left = previews.nth(3); // Data Analytics: bars
    await left.scrollIntoViewIfNeeded();
    await left.hover();
    await expect(left).toHaveCSS("translate", "4px -4px");
    await expect(left).toHaveCSS("box-shadow", /-10px 10px 0px 0px$/);
    await expect(left.locator("[data-grow='y']").first()).toHaveCSS("animation-name", "card-bar-y");
  });

  // Proves service pages have every agreed section in order, four "what we build" items, and that
  // the AI page links its ScentHunt example.
  test("service pages: problem, approach, what we build, example, deliverables", async ({
    page,
  }) => {
    for (const [slug, name] of [
      ["ai", "an AI project"],
      ["web", "a website"],
    ] as const) {
      await page.goto(`/services/${slug}`);
      expect(await topSections(page)).toEqual([
        "page-title",
        "problem-title",
        "approach-title",
        "build-title",
        "example",
        "deliverables-title",
        "pilot-cta-title",
      ]);
      await expect(page.locator("#approach-title")).toHaveText(`How we work on ${name}`);
      await expect(page.locator("section[aria-labelledby='build-title'] li h3")).toHaveCount(4);
    }
    // The AI page names its project example; Web Development has none to name.
    await page.goto("/services/ai");
    await expect(
      page.locator("#example").getByRole("link", { name: "Read about ScentHunt" }),
    ).toHaveAttribute("href", "/work/scenthunt");
  });

  // Proves /work lists all six projects: on wide screens as a retro desktop with keyboard-usable
  // tabs that open one window at a time, on narrow screens as a list; the three name-only projects
  // are labelled cards without links.
  test("/work: the project library with all six projects", async ({ page }, info) => {
    await page.goto("/work");
    expect(await topSections(page)).toEqual([
      "page-title",
      "library",
      "in-progress",
      "work-cta-title",
    ]);
    const wide = page.viewportSize()!.width >= 1024;
    if (wide) {
      // The retro desktop: six projects in the PROJECTS window; choosing one opens its window.
      const tabs = page.getByRole("tab");
      await expect(tabs).toHaveText([
        /ScentHunt/,
        /BookFlow/,
        /Retail analytics/,
        /Job Skill Gap Analyzer/,
        /SENTINEL/,
        /AIOps Monitoring/,
      ]);
      await tabs.nth(1).click();
      await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
      await expect(page.getByRole("tabpanel")).toContainText("BookFlow");
      // One project at a time: opening another closes the previous window.
      const windows = page.locator("#library .grid > div:last-child > .window");
      await expect(windows).toHaveCount(1);
      await tabs.nth(2).click();
      await expect(windows).toHaveCount(1);
      await expect(page.getByRole("tabpanel")).toContainText("Retail analytics");
      await expect(page.getByRole("tabpanel")).not.toContainText("BookFlow");
      await tabs.nth(1).click();
      await expect(
        page.getByRole("tabpanel").getByRole("link", { name: "Read about BookFlow" }),
      ).toHaveAttribute("href", "/work/bookflow");
      await tabs.nth(4).click();
      await expect(page.getByRole("tabpanel")).toContainText("listed by name only");
      // Arrow keys move between tabs (the tab pattern), selecting as they go.
      await page.keyboard.press("ArrowDown");
      await expect(tabs.nth(5)).toBeFocused();
      await expect(tabs.nth(5)).toHaveAttribute("aria-selected", "true");
    } else {
      await expect(page.locator("#library li h3")).toHaveText([
        "ScentHunt",
        "BookFlow",
        "Retail analytics",
      ]);
    }
    // Record which layout ran, to help when reading the test report.
    info.annotations.push({ type: "layout", description: wide ? "desktop library" : "stacked" });
    // The three projects without approved details: labelled cards, no pages.
    const progress = page.locator("#in-progress li");
    await expect(progress.locator("h3")).toHaveText([
      "Job Skill Gap Analyzer",
      "SENTINEL",
      "AIOps Monitoring & Incident Intelligence",
    ]);
    await expect(progress.locator("a")).toHaveCount(0);
  });

  // Proves /about has its agreed sections (no process timeline), the five capabilities and the
  // tool list, and that the capability row scrolls sideways with snapping, arrow buttons and a
  // working custom scrollbar.
  test("/about: capabilities row, audiences, approach, technology (no process, no facts)", async ({
    page,
  }) => {
    await page.goto("/about");
    expect(await topSections(page)).toEqual([
      "page-title",
      "capabilities-title",
      "who-title",
      "approach", // the hero's "Explore our approach" target (#approach)
      "stack-title",
      "about-cta-title",
    ]);
    await expect(
      page.locator("section[aria-labelledby='capabilities-title'] article h3"),
    ).toHaveText([
      "AI Development",
      "Custom Software Development",
      "Web Development",
      "Data Analytics",
      "Automation",
    ]);
    await expect(page.getByRole("list", { name: "Development tools" }).locator("li")).toHaveText([
      "Python",
      "FastAPI",
      "Flask",
      "SQL",
      "Docker",
      "Next.js",
      "Power BI",
    ]);
    // The timeline lives on the homepage only.
    await expect(page.locator(".timeline")).toHaveCount(0);
    await expect(page.getByText("What the studio builds")).toHaveCount(0);

    // The capability cards sit side by side in one horizontal row that scrolls and snaps.
    const rail = page.getByRole("list", { name: "AIDIS services" });
    await expect(rail).toHaveCSS("scroll-snap-type", /x mandatory/);
    // Each card's top, width and left edge, to check they form one row of equal cards.
    const boxes = await rail
      .locator(":scope > li")
      .evaluateAll((els) =>
        els
          .map((e) => e.getBoundingClientRect())
          .map((r) => ({ top: Math.round(r.top), w: Math.round(r.width), x: r.x })),
      );
    expect(boxes).toHaveLength(5);
    expect(new Set(boxes.map((b) => b.top)).size).toBe(1);
    expect(new Set(boxes.map((b) => b.w)).size).toBe(1);
    for (let i = 1; i < boxes.length; i++) expect(boxes[i].x).toBeGreaterThan(boxes[i - 1].x);
    const { scrollWidth, clientWidth } = await rail.evaluate((e) => ({
      scrollWidth: e.scrollWidth,
      clientWidth: e.clientWidth,
    }));
    expect(scrollWidth).toBeGreaterThan(clientWidth);
    // The next card peeks in: the second card starts inside the visible row.
    expect(boxes[1].x).toBeLessThan((await rail.boundingBox())!.x + clientWidth);
    // The arrow buttons exist only above the phone width.
    if (!isCompactProject(test.info().project.name)) {
      const next = page.getByRole("button", { name: "Show next cards" });
      await expect(page.getByRole("button", { name: "Show previous cards" })).toBeDisabled();
      await next.click();
      await expect.poll(() => rail.evaluate((e) => e.scrollLeft)).toBeGreaterThan(100);
    }
    // The retro scrollbar replaces the native one and really drives the row.
    await expect(rail).toHaveAttribute("data-enhanced", "");
    const bar = page.getByRole("scrollbar", { name: "Scroll AIDIS services" });
    await expect(bar).toBeVisible();
    await rail.evaluate((e) => e.scrollTo({ left: 0, behavior: "instant" }));
    await expect(bar).toHaveAttribute("aria-valuenow", "0");
    const thumb = bar.locator(".rail-bar-thumb");
    await bar.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300); // let the phone header settle after the page scroll
    const t = (await thumb.boundingBox())!;
    const track = (await bar.boundingBox())!;
    // Drag the scrollbar thumb all the way to the right end of its track.
    await page.mouse.move(t.x + t.width / 2, t.y + t.height / 2);
    await page.mouse.down();
    await page.mouse.move(track.x + track.width, t.y + t.height / 2, { steps: 8 });
    await page.mouse.up();
    await expect.poll(() => bar.getAttribute("aria-valuenow")).toBe("100");
    await expect
      .poll(() => rail.evaluate((e) => Math.round(e.scrollWidth - e.clientWidth - e.scrollLeft)))
      .toBeLessThanOrEqual(4);
    // The thumb follows when the row itself is scrolled (touch, trackpad, wheel or keys).
    await rail.evaluate((e) => e.scrollTo({ left: 0, behavior: "instant" }));
    await expect
      .poll(async () => Math.round((await thumb.boundingBox())!.x - track.x))
      .toBeLessThanOrEqual(3);
  });
});

test.describe("order review demo (roadmap §8.2)", () => {
  // The live demo lives on the Automation service page; the homepage shows an excerpt of it.
  // Proves the order review demo starts with sample data, reveals orders to review, expands an
  // order's explanation, resets, and never calls a missing payment a confirmed loss.
  test("initial state, try the demo, view all, reset and explanations", async ({ page }) => {
    await page.goto("/services/automation");
    const demo = page.locator("section[aria-labelledby='order-review-title']");
    await expect(demo.getByText("Sample data · fictional prototype")).toBeVisible();
    await expect(demo.getByText("PKR 16,500")).toBeVisible();
    await expect(demo.getByText("PKR 14,000")).toBeVisible();
    const rows = demo.locator("ul li");
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText("Order 1042");
    await expect(rows.first()).toContainText("Short by PKR 500");

    // "Try the demo" moves focus to the demo and shows the orders that need review.
    await page.getByRole("link", { name: "Try the demo" }).click();
    await expect(page.locator("#order-review-title")).toBeFocused();
    await expect(rows).toHaveCount(2);
    await expect(demo.getByRole("status")).toHaveText("Showing 2 orders that need review.");

    await demo.getByRole("button", { name: "View all 12" }).click();
    await expect(rows).toHaveCount(12);
    await expect(rows.nth(0)).toContainText("Order 1042");
    await expect(rows.nth(1)).toContainText("Order 1043");
    await expect(rows.nth(1)).toContainText("No payment record");
    await expect(rows.nth(2)).toContainText("Order 1032");
    await expect(demo.getByRole("button", { name: "View all 12" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    const order1043 = demo.getByRole("button", { name: "Order 1043" });
    await order1043.click();
    await expect(order1043).toHaveAttribute("aria-expanded", "true");
    await expect(rows.nth(1)).toContainText("not a confirmed loss");

    await demo.getByRole("button", { name: "Reset example" }).click();
    await expect(rows).toHaveCount(1);
    await expect(demo.getByText("Sample data · fictional prototype")).toBeVisible();
    // Never describes a missing payment as lost.
    await expect(demo).not.toContainText(/\bconfirmed loss\b(?!.*not)/);
  });

  // Proves the demo's call to action opens /contact with the automation brief already chosen.
  test("CTA opens the automation brief card", async ({ page }) => {
    await page.goto("/services/automation");
    await page.getByRole("link", { name: "Discuss my order workflow" }).first().click();
    await expect(page).toHaveURL(/\/contact\?service=automation$/);
    await expect(page.getByRole("dialog", { name: "Discuss my order workflow" })).toBeVisible();
    await expect(page.locator("#brief-form input[name=service]")).toHaveValue("automation");
  });

  // Proves visitors without JavaScript still see the demo's figures, the key finding and the call to action.
  test("static fallback without JavaScript", async ({ browser }, info) => {
    desktopOnly(info.project.name);
    // A new context, because JavaScript can only be switched off when the context is created.
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto("http://localhost:3100/services/automation");
    const demo = page.locator("section[aria-labelledby='order-review-title']");
    await expect(demo.getByText("PKR 16,500")).toBeVisible();
    await expect(demo.getByText(/Order 1043: No courier payment record/)).toBeVisible();
    await expect(demo.getByRole("link", { name: "Discuss my order workflow" })).toBeVisible();
    await context.close();
  });
});

test.describe("sample workflow demos", () => {
  // Proves the BookFlow demo accepts an order once, blocks a duplicate, pauses an order with no cover,
  // queues it once a cover is added, and resets.
  test("BookFlow blocks duplicates and pauses a missing cover", async ({ page }) => {
    await page.goto("/work/bookflow");
    const status = page.locator("section[aria-labelledby='bookflow-demo-title'] [role=status]");
    await page.getByRole("button", { name: "Submit order BF-2041" }).click();
    await expect(status).toContainText("BF-2041 accepted");
    await page.getByRole("button", { name: "Submit order BF-2041" }).click();
    await expect(status).toContainText("BF-2041 blocked");
    await page.getByRole("button", { name: "Submit order BF-2042" }).click();
    await expect(status).toContainText("BF-2042 paused");
    await expect(page.getByText("Paused: cover missing", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Add sample cover to BF-2042" }).click();
    await expect(status).toContainText("BF-2042 cover added");
    await expect(page.getByText("Queued for simulated printing", { exact: true })).toHaveCount(2);
    await page.getByRole("button", { name: "Reset example" }).click();
    await expect(status).toHaveText("No orders submitted yet.");
  });

  // Proves the retail demo's filters change the order count and the CSV download holds exactly
  // the filtered orders (header + 6 rows).
  test("Retail analytics filters and downloads the selected orders", async ({ page }) => {
    await page.goto("/work/retail-analytics");
    await expect(page.getByText("Orders selected", { exact: true }).locator("..")).toContainText(
      "72",
    );
    await page.getByLabel("City").selectOption("Lahore");
    await expect(page.getByText("Orders selected", { exact: true }).locator("..")).toContainText(
      "18",
    );
    await page.getByLabel("Channel").selectOption("WhatsApp");
    await expect(page.getByText("Orders selected", { exact: true }).locator("..")).toContainText(
      "6",
    );
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: /Download CSV/ }).click(),
    ]);
    expect(download.suggestedFilename()).toBe("aidis-sample-orders-lahore-whatsapp.csv");
    // Read the downloaded file and split it into lines (CSV uses Windows line endings).
    const csv = readFileSync((await download.path())!, "utf8")
      .trimEnd()
      .split("\r\n");
    expect(csv).toHaveLength(7);
    expect(csv.slice(1).every((l) => l.includes(",Lahore,WhatsApp,"))).toBe(true);
  });

  // Proves the ScentHunt demo explains why its top match was chosen, keeps results within the
  // chosen price limit and says so when nothing fits.
  test("ScentHunt explains the top match and respects the price limit", async ({ page }) => {
    await page.goto("/work/scenthunt");
    const result = page.locator("section[aria-labelledby='scenthunt-demo-title'] [role=status]");
    await expect(result).toContainText("Cedar Study");
    await expect(result).toContainText("Matches your woody scent family (+3).");
    await page.getByText("Up to PKR 3,000").click();
    await expect(result).toContainText("Morning Jasmine");
    await page.getByText("Celebration").click();
    await page.getByText("Amber", { exact: true }).click();
    await expect(result).toContainText("No blend within PKR 3,000");
    await expect(
      page.locator("section[aria-labelledby='scenthunt-demo-title'] ol > li"),
    ).toHaveCount(8);
  });
});

test.describe("contact form", () => {
  // Proves an empty brief shows a focused error summary and no success mark; a valid brief
  // opens the noindex Thank-you page with its reference.
  test("shows an error summary, then sends and returns a reference", async ({ page }, info) => {
    test.slow(); // two server round trips; Firefox and WebKit are slower under parallel load
    // Unique address per worker keeps the shared rate limit from interfering.
    await page.setExtraHTTPHeaders({
      "x-forwarded-for": `10.251.${info.workerIndex % 250}.${Date.now() % 250}`,
    });
    await page.goto("/contact");
    // Wait for scripts: a click before hydration takes the (valid) no-JavaScript route instead.
    await page.locator("form[data-ready]").waitFor({ state: "attached" });
    await page.locator("#brief a[data-service='unsure']").click();
    await page.getByRole("button", { name: "Send project brief" }).click();
    const summary = page.locator("#error-summary");
    await expect(summary).toBeFocused();
    await expect(summary.locator("li")).toHaveCount(3); // the card already chose the service
    await expect(page.getByLabel("Name")).toHaveAttribute("aria-invalid", "true");
    // The success mark is never shown for a rejected brief (desktop premium brief).
    await expect(page.locator(".success-mark")).toHaveCount(0);

    await page.getByLabel("Name").fill("TEST Visitor");
    await page.getByLabel("Email").fill("visitor@example.com");
    await page
      .getByLabel("What would you like to improve?")
      .fill("TEST: we prepare the same sales report by hand every Monday.");
    await page.getByRole("button", { name: "Send project brief" }).click();
    // Only a confirmed save opens the Thank-you page, which shows the reference.
    // Allow for a slow server: the form itself waits up to 15 s for a reply.
    await expect(page).toHaveURL(/\/thank-you\?ref=AID-[0-9A-Z]{4}-[0-9A-Z]{4}$/, {
      timeout: 15_000,
    });
    await expect(page.getByText("We received your project brief", { exact: true })).toBeVisible();
    // The Contact page stays cached in the background, so look only at what is visible.
    await expect(
      page.getByText(/AID-[0-9A-Z]{4}-[0-9A-Z]{4}/).filter({ visible: true }),
    ).toBeVisible();
    // The Thank-you page is kept out of search results.
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });
});

/*
 * Contact cards (26 Dec 2026): one RetroUI-style card per service plus "Not sure yet"; each opens a
 * brief popup with that service's heading and the service chosen. The draft survives closing the
 * popup and switching service; ?service= opens the matching popup.
 */
test.describe("contact cards", () => {
  const cards = [
    ["ai", "Discuss an AI project"],
    ["software", "Discuss an internal tool"],
    ["web", "Discuss a website"],
    ["analytics", "Discuss a reporting dashboard"],
    ["automation", "Discuss my order workflow"],
    ["unsure", "Discuss a project"],
  ] as const;

  // Proves the contact page starts with only the cards: the form and popup stay hidden until a card is chosen.
  test("the form is not shown until a card opens its popup", async ({ page }) => {
    await page.goto("/contact");
    await page.locator("form[data-ready]").waitFor({ state: "attached" });
    await expect(page.locator("#brief a[data-service]")).toHaveCount(cards.length);
    await expect(page.getByLabel("Name")).toBeHidden();
    await expect(page.getByRole("dialog")).toBeHidden();
  });

  // Proves each card opens a popup with its own heading and service, the popup fits the screen,
  // and Escape closes it and returns focus to the card.
  test("each card opens its own brief with the service chosen", async ({ page }) => {
    test.slow(); // six popups in a row
    await page.goto("/contact");
    await page.locator("form[data-ready]").waitFor({ state: "attached" });
    for (const [service, heading] of cards) {
      const card = page.locator(`#brief a[data-service='${service}']`);
      await card.click();
      const dialog = page.getByRole("dialog", { name: heading });
      await expect(dialog).toBeVisible();
      // The card is the service: no service field, its value is sent with the brief.
      await expect(dialog.getByLabel("Service", { exact: true })).toHaveCount(0);
      await expect(dialog.locator("input[type=hidden][name=service]")).toHaveValue(service);
      // The popup fits the screen; its body scrolls instead of the page.
      const box = (await dialog.boundingBox())!;
      const { width, height } = page.viewportSize()!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      expect(box.y + box.height).toBeLessThanOrEqual(height);
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(card).toBeFocused(); // focus returns to the card that opened it
    }
  });

  // Proves typed details survive closing the popup and choosing another service, so visitors
  // never lose their draft.
  test("the draft is kept when the popup closes or the service changes", async ({ page }) => {
    await page.goto("/contact");
    await page.locator("form[data-ready]").waitFor({ state: "attached" });
    await page.locator("#brief a[data-service='web']").click();
    await page.getByLabel("Name").fill("TEST Draft Visitor");
    await page.getByRole("button", { name: "Close the brief" }).click();
    await expect(page.getByRole("dialog")).toBeHidden();
    await page.locator("#brief a[data-service='ai']").click();
    await expect(page.getByRole("dialog", { name: "Discuss an AI project" })).toBeVisible();
    await expect(page.getByLabel("Name")).toHaveValue("TEST Draft Visitor");
    await expect(page.locator("#brief-form input[name=service]")).toHaveValue("ai");
  });

  // Proves a `?service=` link (from a service page) opens that service's popup straight away.
  test("a service page link opens that service's popup", async ({ page }) => {
    await page.goto("/contact?service=analytics");
    await expect(page.getByRole("dialog", { name: "Discuss a reporting dashboard" })).toBeVisible();
    await expect(page.locator("#brief-form input[name=service]")).toHaveValue("analytics");
  });

  // Proves the "Brief ready" meter reports the real share of required fields to screen readers,
  // while its on-screen figure climbs to 100 on hover or scroll and drops back afterwards.
  test("the brief-ready meter follows the fields and climbs while the send button is hovered", async ({
    page,
  }) => {
    await page.goto("/contact");
    await page.locator("form[data-ready]").waitFor({ state: "attached" });
    await page.locator("#brief a[data-service='web']").click();
    const meter = page.getByRole("progressbar", { name: "Brief ready" });
    const status = page.locator(".brief-status");
    await expect(meter).toHaveAttribute("aria-valuenow", "0");
    await expect(status).toContainText(/waiting for 3 fields/i);
    await page.getByLabel("Name").fill("TEST Meter Visitor");
    await page.getByLabel("Email").fill("meter@example.com");
    await expect(meter).toHaveAttribute("aria-valuenow", "67");
    await expect(status).toContainText(/waiting for 1 field/i);
    // The figure on screen (drawn by CSS) moves to this value in ten steps.
    // Input: none. Output: a promise of the figure currently drawn on screen.
    const shown = () => page.locator(".brief-meter-pct").getAttribute("data-shown");
    const body = page.locator(".retro-popup-body");
    // Input: none. Output: a promise that resolves after scrolling the popup body to its top.
    const toTop = () => body.evaluate((b) => b.scrollTo(0, 0));
    await toTop();
    await expect.poll(shown).toBe("67");
    const send = page.getByRole("button", { name: "Send project brief" });
    await send.hover();
    await expect.poll(shown).toBe("100");
    await expect(meter).toHaveAttribute("aria-valuenow", "67"); // the real value never changes
    await page.mouse.move(0, 0);
    await page.getByLabel("Name").focus(); // leave the button (hover and focus)
    await toTop();
    await expect.poll(shown).toBe("67");

    // It also climbs with the scroll through the brief (when the popup scrolls at all).
    const scrolls = await body.evaluate((b) => b.scrollHeight - b.clientHeight > 1);
    if (scrolls) {
      await body.evaluate((b) => b.scrollTo(0, b.scrollHeight));
      await expect.poll(shown).toBe("100");
      await toTop();
      await expect.poll(shown).toBe("67");
    }
  });
});

test.describe("contact form without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  // Proves the form still sends without JavaScript through the server action (with a visible service field).
  test("submits through the server action", async ({ page }, info) => {
    // A unique fake client IP per run keeps this test clear of the form's rate limit.
    await page.setExtraHTTPHeaders({
      "x-forwarded-for": `10.252.${info.workerIndex % 250}.${Date.now() % 250}`,
    });
    await page.goto("/contact?service=web");
    await page.getByLabel("Name").fill("TEST No-JS Visitor");
    await page.getByLabel("Email").fill("nojs@example.com");
    await page.getByLabel("Service", { exact: true }).selectOption("web");
    await page
      .getByLabel("What would you like to improve?")
      .fill("TEST: our website needs a clearer booking page for customers.");
    await page.getByRole("button", { name: "Send project brief" }).click();
    // Without JavaScript the server action shows the confirmation in place, with its reference.
    await expect(page.getByText("Thank you — we received your project brief")).toBeVisible();
    await expect(page.getByText(/AID-[0-9A-Z]{4}-[0-9A-Z]{4}/)).toBeVisible();
  });
});

/* Browser-tab icon (24 Dec 2026): the AIDIS mark alone on a transparent background. */
test.describe("favicon", () => {
  // Proves the page links the mark-only icons in every size, the SVG is a true vector with no
  // background, and the old full-logo PNG is gone (404).
  test("serves the mark-only icons and no longer the full-logo PNG", async ({
    page,
    request,
  }, info) => {
    test.skip(info.project.name !== "desktop", "markup and files, once");
    await page.goto("/");
    // Each icon link as "rel type sizes", in page order.
    const icons = await page
      .locator("link[rel='icon'], link[rel='apple-touch-icon']")
      .evaluateAll((ls) =>
        ls.map(
          (l) => `${l.getAttribute("rel")} ${l.getAttribute("type")} ${l.getAttribute("sizes")}`,
        ),
      );
    expect(icons).toEqual([
      "icon image/x-icon 48x48",
      "icon image/svg+xml any",
      "icon image/png 16x16",
      "icon image/png 32x32",
      "icon image/png 48x48",
      "apple-touch-icon image/png 180x180",
    ]);
    const svg = await (await request.get("/icon.svg")).text();
    expect(svg).toContain('viewBox="0 0 1001 1001"');
    expect(svg).not.toMatch(/<rect|<image/); // a real vector, with no background box
    expect((await request.get("/favicon.ico")).status()).toBe(200);
    expect((await request.get("/icon.png")).status()).toBe(404);
  });
});

/*
 * First screens: the whole hero fits the viewport. Home, About, Services and Work have full-screen
 * heroes (25 Dec 2026): they fill the screen under the header and the next section starts below.
 * The other pages hide their hero pictures on phones so the text fits on its own.
 */
test.describe("first screen fits", () => {
  const firstScreens = [
    "/",
    "/about",
    "/services",
    "/services/ai",
    "/services/web",
    "/services/analytics",
    "/work",
    "/work/retail-analytics",
    "/contact",
  ];
  // Proves on every project's screen size that nothing in the first section reaches below the screen.
  test("every page's hero fits without scrolling", async ({ page }) => {
    test.setTimeout(90_000);
    const { width, height } = page.viewportSize()!;
    for (const route of firstScreens) {
      await page.goto(route);
      // The lowest bottom edge of any visible element inside the first section.
      const m = await page.evaluate(() => {
        const s = document.querySelector("main section")!;
        let all = 0;
        for (const el of s.querySelectorAll("*")) {
          const r = el.getBoundingClientRect();
          if (r.width && r.height) all = Math.max(all, r.bottom);
        }
        return { all };
      });
      expect(m.all, `${route} at ${width}×${height}`).toBeLessThanOrEqual(height);
    }
  });

  // Proves the main pages' heroes fill exactly one screen, the next section starts below it, and
  // the pixel illustration is shown.
  test("main pages have a full-screen hero with its picture", async ({ page }) => {
    const { width, height } = page.viewportSize()!;
    for (const route of ["/", "/about", "/services", "/work", "/contact"]) {
      await page.goto(route);
      const m = await page.evaluate(() => {
        const s = document.querySelector("main section")!;
        const next = s.nextElementSibling ?? document.querySelector("main section ~ section");
        // The illustration that is actually displayed (desktop or phone version).
        const visual = [...s.querySelectorAll(".px-canvas")].find(
          (c) => getComputedStyle(c).display !== "none",
        );
        return {
          hero: s.getBoundingClientRect().height,
          nextTop: next ? next.getBoundingClientRect().top : Infinity,
          visual: visual ? visual.getBoundingClientRect().height : -1,
        };
      });
      const at = `${route} at ${width}×${height}`;
      expect(Math.abs(m.hero - height), at).toBeLessThanOrEqual(2);
      expect(m.nextTop, at).toBeGreaterThanOrEqual(height - 2);
      // Every page shows its pixel illustration (the desktop or the phone composition).
      expect(m.visual, at).toBeGreaterThan(0);
    }
  });
});

/*
 * Pixel-art heroes (Dec 2026 hero brief): each main page (plus /contact) types its own sentences one
 * at a time, offers two actions (down this page, then the next page), and shows the illustration
 * composed for the screen (desktop from 768px, phone below).
 */
test.describe("pixel heroes", () => {
  // For each page: the H1 sentence, the second typed sentence and the two [name, href] actions.
  const heroes = [
    {
      path: "/",
      first: "We build intelligent software.",
      second: "We automate everyday work.",
      actions: [
        ["Explore AIDIS", "#services"],
        ["Who we are", "/about"],
      ],
    },
    {
      path: "/about",
      first: "We turn complex problems into practical solutions.",
      second: "We build software around real business needs.",
      actions: [
        ["Explore our approach", "#approach"],
        ["What we do", "/services"],
      ],
    },
    {
      path: "/services",
      first: "We build tools around your workflow.",
      second: "We automate repetitive business tasks.",
      actions: [
        ["Explore services", "#services-list"],
        ["View our work", "/work"],
      ],
    },
    {
      path: "/work",
      first: "Explore software built around real problems.",
      second: "See ideas become interactive solutions.",
      actions: [
        ["Open the library", "#library"],
        ["Discuss a project", "/contact"],
      ],
    },
    {
      path: "/contact",
      first: "Tell us about one task you’d like to improve.",
      second: "Share one example of the result you need.",
      actions: [
        ["Write your brief", "#brief"],
        ["Email us", "mailto:aidataintelligencestudio@gmail.com"],
      ],
    },
  ] as const;

  for (const h of heroes) {
    // Proves the hero keeps the first sentence in the H1, types the second sentence in the VT323
    // face, links its two actions, and shows the right illustration with its own motion.
    test(`${h.path}: typed sentences, two actions and the illustration for this screen`, async ({
      page,
    }) => {
      test.setTimeout(45_000);
      await page.goto(h.path);
      const hero = page.locator("main section").first();
      await expect(hero.locator("h1")).toHaveText(h.first);
      const actions = hero.getByRole("link");
      await expect(actions).toHaveText(h.actions.map(([name]) => name));
      for (const [name, href] of h.actions) {
        await expect(hero.getByRole("link", { name, exact: true })).toHaveAttribute("href", href);
      }
      // One composition at a time, chosen by the screen width.
      const phone = page.viewportSize()!.width < 768;
      await expect(hero.locator(".px-mob")).toBeVisible({ visible: phone });
      await expect(hero.locator(".px-desk")).toBeVisible({ visible: !phone });
      // The drawing runs its page's own float (Home only floats; the others tilt and turn).
      const motion = h.path === "/" ? "home" : h.path.slice(1);
      await expect(hero.locator(`${phone ? ".px-mob" : ".px-desk"} .px-body`)).toHaveCSS(
        "animation-name",
        `px-m-${motion}`,
      );

      // The typewriter erases the first sentence and types the next one, in its pixel terminal face.
      // (The server renders the first sentence complete; the h1 check above covers it, and under
      // load the erase may already have begun by now.)
      const typed = hero.locator("[data-typed]");
      await expect(hero.locator(".typewriter")).toHaveCSS("font-family", /VT323/);
      await expect.poll(() => typed.textContent(), { timeout: 8000 }).not.toBe(h.first);
      await expect(typed).toHaveText(h.second, { timeout: 15_000 });
      // The h1 stays put while the visible copy changes.
      await expect(hero.locator("h1")).toHaveText(h.first);
    });
  }

  // Proves reduced-motion visitors see the first sentence without typing and no endless animation.
  test("reduced motion: the first sentence stays still and nothing floats", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/services");
    const hero = page.locator("main section").first();
    // Wait longer than the typewriter would need, to be sure it never starts.
    await page.waitForTimeout(4000);
    await expect(hero.locator("[data-typed]")).toHaveText("We build tools around your workflow.");
    const moving = await hero.evaluate((s) =>
      s
        .getAnimations({ subtree: true })
        .filter((a) => a.effect?.getTiming().iterations === Infinity),
    );
    expect(moving).toHaveLength(0);
  });
});

/*
 * Site journey (navigation brief, 26 Dec 2026): Home → About → Services → Work → Project inquiry.
 * Each hero's first action scrolls this page to its next useful section (no reload, heading clear
 * of the header); the second moves to the next page, and browser history goes back and forth.
 */
test.describe("site journey", () => {
  // For each page: [name, #target, heading id] for the scroll action and [name, path, next H1] for the next-page action.
  const journey = [
    {
      path: "/",
      scroll: ["Explore AIDIS", "#services", "#services-title"],
      next: ["Who we are", "/about", "We turn complex problems into practical solutions."],
    },
    {
      path: "/about",
      scroll: ["Explore our approach", "#approach", "#approach-title"],
      next: ["What we do", "/services", "We build tools around your workflow."],
    },
    {
      path: "/services",
      scroll: ["Explore services", "#services-list", "#services-list-title"],
      next: ["View our work", "/work", "Explore software built around real problems."],
    },
    {
      path: "/work",
      scroll: ["Open the library", "#library", "#library-title"],
      next: ["Discuss a project", "/contact", "Tell us about one task you’d like to improve."],
    },
  ] as const;

  /**
   * The heading sits fully on screen, below the header, near the top (no long scroll past it).
   *
   * Input: `page`; `selector`, a CSS selector for the heading.
   * Output: a promise that resolves once the heading is in place (fails the test otherwise).
   */
  /** The heading sits fully on screen, below the header, near the top (no long scroll past it). */
  async function expectHeadingClear(page: Page, selector: string) {
    const heading = page.locator(selector);
    const half = page.viewportSize()!.height / 2;
    await expect(heading).toBeInViewport();
    await expect
      .poll(() =>
        heading.evaluate((h, limit) => {
          const top = h.getBoundingClientRect().top;
          const header = document.querySelector("header")!.getBoundingClientRect().bottom;
          return top >= Math.max(header, 0) && top < limit;
        }, half),
      )
      .toBe(true);
  }

  for (const step of journey) {
    // Proves the first hero action scrolls this page without a reload, the second opens the next
    // page in the journey, and back/forward history works between them.
    test(`${step.path}: first action scrolls this page, second opens the next`, async ({
      page,
    }) => {
      await page.goto(step.path);
      const hero = page.locator("main section").first();
      // A marker that only survives if the page does not reload.
      await page.evaluate(() => ((window as unknown as { __stay: boolean }).__stay = true));

      const [scrollName, hash, heading] = step.scroll;
      await hero.getByRole("link", { name: scrollName, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`${step.path === "/" ? "/" : step.path}${hash}$`));
      await expectHeadingClear(page, heading);
      expect(await page.evaluate(() => (window as unknown as { __stay?: boolean }).__stay)).toBe(
        true,
      );

      const [nextName, nextPath, nextH1] = step.next;
      await page.goto(step.path);
      await hero.getByRole("link", { name: nextName, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`${nextPath}$`));
      // (While the transition runs the old page is still on screen, so look for the new heading.)
      await expect(page.getByRole("heading", { level: 1, name: nextH1 })).toBeAttached();
      // The header marks the page now shown (the inquiry page marks "Start a project").
      const header = page.getByRole("banner");
      await expect(header.locator('[aria-current="page"]').first()).toBeAttached();

      // Back returns to the page the visitor came from; forward goes on again.
      await page.goBack();
      await expect(page).toHaveURL(new RegExp(`${step.path === "/" ? "/$" : `${step.path}$`}`));
      await expect(hero.getByRole("link", { name: nextName, exact: true })).toBeVisible();
      await page.goForward();
      await expect(page).toHaveURL(new RegExp(`${nextPath}$`));
    });
  }

  // Proves a URL with a #section (direct visit or refresh) lands with that section's heading in view.
  test("direct visits and refreshes land on the section in the address", async ({ page }) => {
    // Eight page loads (four visits, four reloads): alone this takes up to ~26 s in Firefox and
    // Safari, so the default 30 s limit times out when other tests share the machine.
    test.slow();
    for (const { path, scroll } of journey) {
      await page.goto(`${path}${scroll[1]}`);
      await expectHeadingClear(page, scroll[2]);
      // Safari glides to the section on load too: let it settle, or the reload keeps a midpoint.
      await expect
        .poll(async () => {
          const y = await page.evaluate(() => window.scrollY);
          await page.waitForTimeout(250);
          return y === (await page.evaluate(() => window.scrollY));
        })
        .toBe(true);
      await page.reload();
      await expectHeadingClear(page, scroll[2]);
    }
  });

  // Proves the contact hero's first action scrolls to the cards without a reload and the second is an email link.
  test("contact: the first action scrolls to the brief form, the second opens email", async ({
    page,
  }) => {
    await page.goto("/contact");
    const hero = page.locator("main section").first();
    await page.evaluate(() => ((window as unknown as { __stay: boolean }).__stay = true));
    await hero.getByRole("link", { name: "Write your brief", exact: true }).click();
    await expect(page).toHaveURL(/\/contact#brief$/);
    await expectHeadingClear(page, "#start-title");
    await expect(page.locator("#brief a[data-service]").first()).toBeInViewport();
    expect(await page.evaluate(() => (window as unknown as { __stay?: boolean }).__stay)).toBe(
      true,
    );
    await expect(hero.getByRole("link", { name: "Email us", exact: true })).toHaveAttribute(
      "href",
      /^mailto:/,
    );
  });

  // Proves each service in the /services list jumps to its own catalogue row, which links to its full page.
  test("services: each listed service jumps to its catalogue entry", async ({ page }) => {
    await page.goto("/services");
    await page
      .locator("main section")
      .first()
      .getByRole("link", { name: "Explore services" })
      .click();
    const list = page.locator("#services-list");
    await expectHeadingClear(page, "#services-list-title");
    const links = list.getByRole("listitem").getByRole("link");
    await expect(links).toHaveCount(5);
    const hrefs = await links.evaluateAll((as) => as.map((a) => a.getAttribute("href")!));
    for (const href of hrefs) {
      expect(href).toMatch(/^#service-[a-z-]+$/);
      await expect(page.locator(href)).toHaveCount(1);
    }
    // The third service: the jump lands on its catalogue row, clear of the header (phones show
    // the row's preview first, then its title).
    await links.nth(2).click();
    await expect(page).toHaveURL(new RegExp(`/services${hrefs[2]}$`));
    await expectHeadingClear(page, hrefs[2]);
    await expect(page.locator(`${hrefs[2]} h3`)).toBeInViewport();
    // And its full page is one more click away.
    await expect(page.locator(hrefs[2]).getByRole("link", { name: /Learn more/ })).toHaveAttribute(
      "href",
      `/services/${hrefs[2].slice("#service-".length)}`,
    );
  });

  // Proves reduced-motion visitors get instant jumps instead of smooth scrolling, still landing correctly.
  test("reduced motion: section links jump without smooth scrolling", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/services");
    await expect(page.locator("html")).toHaveCSS("scroll-behavior", "auto");
    await page
      .locator("main section")
      .first()
      .getByRole("link", { name: "Explore services" })
      .click();
    await expectHeadingClear(page, "#services-list-title");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
