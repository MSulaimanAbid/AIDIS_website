import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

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

const desktopOnly = (name: string) => test.skip(name !== "desktop", "behaviour, not layout");

async function axe(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  return results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`);
}

test.describe("public routes", () => {
  for (const route of routes) {
    test(`${route} renders with one H1, no overflow and no axe violations`, async ({ page }) => {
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

  test("every internal link resolves", async ({ page, request }, info) => {
    desktopOnly(info.project.name);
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
 * The five service names link to their pages from the homepage's "What AIDIS builds" rows and
 * from the services index in the /services first screen.
 */
test.describe("service links", () => {
  const lists = [
    ["/", "#services"],
    ["/services", "nav[aria-label='Choose a service']"],
  ] as const;
  for (const [start, list] of lists) {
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
        const link = page.locator(list).getByRole("link", { name, exact: true });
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

  const projectPages = [
    ["scenthunt", "ScentHunt", "AI Development", "ai", "scenthunt-demo-title"],
    ["bookflow", "BookFlow", "Custom Software Development", "software", "bookflow-demo-title"],
    ["retail-analytics", "Retail analytics", "Data Analytics", "analytics", "retail-demo-title"],
  ] as const;
  for (const [slug, title, service, serviceSlug, demoTitle] of projectPages) {
    test(`/work/${slug}: a text-only first screen, then the live demo, then how it works`, async ({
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
      // The illustration left the first screen: the demo is the page's one rich element.
      await expect(hero.locator("figure, [data-parallax]")).toHaveCount(0);

      // Main's top-level sections, in order.
      const sections = await page.locator("main").evaluate((main) =>
        Array.from(main.querySelectorAll("section"))
          .filter((s) => !s.parentElement?.closest("section"))
          .map((s) => s.id || s.getAttribute("aria-labelledby")),
      );
      expect(sections).toEqual(["page-title", "demo", "about-project-title", "project-cta-title"]);
      await expect(page.locator(`#demo section[aria-labelledby='${demoTitle}']`)).toHaveCount(1);
      await expect(page.locator("#about-project-title")).toHaveText("How it works");
      await expect(
        page
          .locator("section[aria-labelledby='about-project-title']")
          .getByRole("link", { name: service, exact: true }),
      ).toHaveAttribute("href", `/services/${serviceSlug}`);

      // "Try the prototype" jumps straight to it.
      await hero.getByRole("link", { name: "Try the prototype" }).click();
      await expect(page).toHaveURL(/#demo$/);
      await expect(page.locator(`#${demoTitle}`)).toBeInViewport();
    });
  }
});

test.describe("order review demo (roadmap §8.2)", () => {
  // The live demo lives on the Automation service page; the homepage shows an excerpt of it.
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

  test("CTA preselects the editable automation service", async ({ page }) => {
    await page.goto("/services/automation");
    await page.getByRole("link", { name: "Discuss my order workflow" }).first().click();
    await expect(page).toHaveURL(/\/contact\?service=automation$/);
    const select = page.getByLabel("Service", { exact: true });
    await expect(select).toHaveValue("automation");
    await select.selectOption("analytics");
    await expect(select).toHaveValue("analytics");
  });

  test("static fallback without JavaScript", async ({ browser }, info) => {
    desktopOnly(info.project.name);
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
    const csv = readFileSync((await download.path())!, "utf8")
      .trimEnd()
      .split("\r\n");
    expect(csv).toHaveLength(7);
    expect(csv.slice(1).every((l) => l.includes(",Lahore,WhatsApp,"))).toBe(true);
  });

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
  test("shows an error summary, then sends and returns a reference", async ({ page }, info) => {
    test.slow(); // two server round trips; Firefox and WebKit are slower under parallel load
    // Unique address per worker keeps the shared rate limit from interfering.
    await page.setExtraHTTPHeaders({
      "x-forwarded-for": `10.251.${info.workerIndex % 250}.${Date.now() % 250}`,
    });
    await page.goto("/contact");
    // Wait for scripts: a click before hydration takes the (valid) no-JavaScript route instead.
    await page.locator("form[data-ready]").waitFor();
    await page.getByRole("button", { name: "Send project brief" }).click();
    const summary = page.locator("#error-summary");
    await expect(summary).toBeFocused();
    await expect(summary.locator("li")).toHaveCount(4);
    await expect(page.getByLabel("Name")).toHaveAttribute("aria-invalid", "true");
    // The success mark is never shown for a rejected brief (desktop premium brief).
    await expect(page.locator(".success-mark")).toHaveCount(0);

    await page.getByLabel("Name").fill("TEST Visitor");
    await page.getByLabel("Email").fill("visitor@example.com");
    await page.getByLabel("Service", { exact: true }).selectOption("unsure");
    await page
      .getByLabel("What would you like to improve?")
      .fill("TEST: we prepare the same sales report by hand every Monday.");
    await page.getByRole("button", { name: "Send project brief" }).click();
    await expect(page.getByText("Thank you — we received your project brief")).toBeVisible();
    await expect(page.getByText(/AID-[0-9A-Z]{4}-[0-9A-Z]{4}/)).toBeVisible();
    // …and only drawn once the server has confirmed the brief with a reference.
    await expect(page.locator(".success-mark")).toBeVisible();
    await page.getByRole("button", { name: "Send another brief" }).click();
    await expect(page.getByLabel("Name")).toHaveValue("");
  });
});

test.describe("contact form without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("submits through the server action", async ({ page }, info) => {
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
    await expect(page.getByText("Thank you — we received your project brief")).toBeVisible();
  });
});
