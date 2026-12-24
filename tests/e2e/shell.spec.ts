import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Projects narrower than 1024px (phones and the 768px tablet) get the compact header and the menu
// dialog; from 1024px the header shows the links inline. Some menu checks run on phones only.
const isPhone = (name: string) => ["mobile", "iphone"].includes(name);
const isCompact = (name: string) => ["mobile", "iphone", "tablet"].includes(name);

test.describe("site shell", () => {
  test("home has one H1 with the headline and landmark structure", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveText(/^We build\s*intelligent\s*software\.\s*$/);
    await expect(page.getByRole("banner")).toBeVisible();
    await expect(page.getByRole("main")).toBeVisible();
    await expect(page.getByRole("contentinfo")).toContainText("Smart Decisions. Smart Solutions.");
  });

  test("homepage hero: headline, description, tagline and both actions", async ({ page }) => {
    await page.goto("/");
    const hero = page.locator("section[aria-labelledby='hero-title']");
    await expect(hero.locator("h1")).toHaveText(/^We build\s*intelligent\s*software\.\s*$/);
    await expect(hero).toContainText(
      "AIDIS builds AI assistants, internal tools, websites, dashboards and automations for startups, online retailers and growing businesses in Pakistan.",
    );
    await expect(hero).toContainText("Smart Decisions. Smart Solutions.");
    await expect(hero.getByRole("link")).toHaveText(["Explore our work", "Start a project"]);
    await hero.getByRole("link", { name: "Explore our work" }).click();
    await expect(page).toHaveURL(/#work$/);
    await expect(page.locator("#work-title")).toBeInViewport();
    await hero.getByRole("link", { name: "Start a project" }).click();
    await expect(page).toHaveURL(/\/contact$/);
  });

  test("homepage: only previews that lead to the dedicated pages", async ({ page }) => {
    await page.goto("/");
    // Hero and five previews, in order (multi-page correction, 24 Dec 2026).
    const sections = await page.locator("main").evaluate((main) =>
      Array.from(main.querySelectorAll("section"))
        .filter((s) => !s.parentElement?.closest("section"))
        .map((s) => s.id || s.getAttribute("aria-labelledby")),
    );
    expect(sections).toEqual([
      "hero-title",
      "services",
      "work",
      "how-we-work",
      "about-strip-title",
      "contact",
    ]);

    // Services preview: the five approved services, each opening its own page.
    const services = page.locator("#services");
    await expect(services.locator("li h3")).toHaveText([
      "AI Development",
      "Custom Software Development",
      "Web Development",
      "Data Analytics",
      "Automation",
    ]);
    for (const slug of ["ai", "software", "web", "analytics", "automation"]) {
      await expect(services.locator(`a[href='/services/${slug}']`)).toHaveCount(1);
    }
    await expect(services.getByRole("link", { name: "All services" })).toHaveAttribute(
      "href",
      "/services",
    );

    // Featured projects: the three prototypes, each opening its page; the library lives on /work.
    const work = page.locator("#work");
    await expect(work.locator("li h3")).toHaveText(["ScentHunt", "BookFlow", "Retail analytics"]);
    for (const slug of ["scenthunt", "bookflow", "retail-analytics"]) {
      await expect(work.locator(`a[href='/work/${slug}']`)).toHaveCount(1);
    }
    await expect(work.getByRole("link", { name: "Open the project library" })).toHaveAttribute(
      "href",
      "/work",
    );
    await expect(page.getByRole("tablist")).toHaveCount(0);

    // Process preview: the four steps.
    await expect(page.locator("#how-we-work li h3")).toHaveText([
      /Discover/,
      /Plan/,
      /Develop/,
      /Deliver/,
    ]);

    // About preview links to About; the contact section is a call to the Contact page, not a form.
    await expect(
      page.locator("section[aria-labelledby='about-strip-title']").getByRole("link", {
        name: "More about AIDIS",
      }),
    ).toHaveAttribute("href", "/about");
    const contact = page.locator("#contact");
    await expect(contact.getByRole("heading", { level: 2 })).toHaveText(
      "Let’s build something useful.",
    );
    await expect(contact.getByRole("link", { name: "Start a project" })).toHaveAttribute(
      "href",
      "/contact",
    );
    await expect(page.locator("main form")).toHaveCount(0);
    await expect(page.getByRole("list", { name: "Development tools" })).toHaveCount(0);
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

  test("from 1024px the header shows the links inline and the contact action", async ({
    page,
  }, info) => {
    test.skip(isCompact(info.project.name), "1024px and wider");
    await page.goto("/");
    const header = page.getByRole("banner");
    await expect(header.getByRole("navigation", { name: "Main" }).getByRole("link")).toHaveText([
      "Home",
      "About",
      "Services",
      "Work",
    ]);
    await expect(header.getByRole("link", { name: "Start a project" })).toBeVisible();
    await expect(header.getByRole("button", { name: "Open menu" })).toBeHidden();
    await expect(header.getByRole("link", { name: "Home", exact: true })).toHaveAttribute(
      "aria-current",
      "page",
    );
    // A solid 64px retro bar that stays in place while the page scrolls.
    expect(Math.round((await header.boundingBox())!.height)).toBe(64);
    await page.mouse.wheel(0, 1200);
    await expect(header).toHaveAttribute("data-scrolled", "");
    await page.waitForTimeout(400);
    expect(Math.round((await header.boundingBox())!.y)).toBe(0);
    await expect(header.getByRole("link", { name: "Start a project" })).toBeInViewport();

    // Every link opens its own page and becomes the current one.
    const nav = header.getByRole("navigation", { name: "Main" });
    for (const [name, path, title] of [
      ["About", "/about", "AIDIS"],
      ["Services", "/services", "Five ways we help your team work smarter"],
      ["Work", "/work", "Sample workflows and research"],
      ["Home", "/", /We build/],
    ] as const) {
      await nav.getByRole("link", { name, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`${path === "/" ? "/" : path}$`));
      await expect(page.locator("h1:visible")).toHaveText(title);
      await expect(nav.getByRole("link", { name, exact: true })).toHaveAttribute(
        "aria-current",
        "page",
      );
    }
  });

  test("below 1024px the header holds the logo and the menu button", async ({ page }, info) => {
    test.skip(!isCompact(info.project.name), "below 1024px");
    await page.goto("/");
    const header = page.getByRole("banner");
    await expect(header.getByRole("button", { name: "Open menu" })).toBeVisible();
    await expect(page.locator("header nav[aria-label='Main']").first()).toBeHidden();
  });

  test("mobile menu is an accessible dialog with Escape, Close and focus return", async ({
    page,
  }, info) => {
    test.skip(!isPhone(info.project.name), "phones only (below 768px)");
    await page.goto("/");
    const header = page.getByRole("banner");
    expect(Math.round((await header.boundingBox())!.height)).toBe(64); // compact bar
    // Below 768px the header bar holds only the logo and the menu button.
    await expect(page.locator("header nav[aria-label='Main']").first()).toBeHidden();
    await expect(page.locator("header a[href='/contact']").first()).toBeHidden();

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
    // The X ignores taps for 600ms after opening (the second tap of a double tap lands on it).
    await page.waitForTimeout(650);
    await dialog.getByRole("button", { name: "Close menu" }).click();
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveAttribute("data-state", "closed");
  });

  test("a double tap on the menu button leaves the menu open", async ({ page }, info) => {
    test.skip(!isPhone(info.project.name), "phones only (below 768px)");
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

  test("mobile menu has no Contact item, leads to the inquiry page, locks scroll and closes", async ({
    page,
  }, info) => {
    test.skip(!isPhone(info.project.name), "phones only (below 768px)");
    test.slow(); // waits for hydration, which can take long when every browser runs at once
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
    const current = dialog.getByRole("link", { name: "Services", exact: true });
    await expect(current).toHaveAttribute("aria-current", "page");
    // The current row's square marker is filled; the others are outlines only.
    const marker = (name: string) =>
      dialog
        .getByRole("link", { name, exact: true })
        .evaluate((a) => getComputedStyle(a, "::before").backgroundColor);
    await expect.poll(() => marker("Services")).toBe("rgb(185, 154, 255)");
    expect(await marker("Work")).toBe("rgba(0, 0, 0, 0)");
    await expect(page.locator("html")).toHaveCSS("overflow", "hidden");

    await expect(dialog.getByRole("link", { name: "Contact", exact: true })).toHaveCount(0);
    await dialog.getByRole("link", { name: "Start a project" }).click();
    await expect(page).toHaveURL(/\/contact$/);
    await expect(dialog).toBeHidden();
    await expect(page.locator("html")).not.toHaveCSS("overflow", "hidden");
  });

  test("mobile header hides while scrolling down and returns on scroll up", async ({
    page,
  }, info) => {
    test.skip(!isPhone(info.project.name), "phones only (below 768px)");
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
    // It really slides out of view (the attribute only moves it below 768px)…
    const top = async () => Math.round((await header.boundingBox())!.y);
    // Fully out of view: the 64px bar and its 2px pixel rule.
    await expect.poll(top).toBeLessThanOrEqual(-64);
    await page.evaluate(() => window.scrollTo({ top: 700, behavior: "instant" }));
    await expect(header).not.toHaveAttribute("data-hidden");
    // …and back.
    await expect.poll(top).toBe(0);
  });

  test("first action is visible at 360×740 without scrolling", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "phone layout, checked once");
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/");
    await expect(
      page.getByRole("main").getByRole("link", { name: "Start a project" }).first(),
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
    const main = page.getByRole("main");
    await expect(main.getByRole("link", { name: "Back to the homepage" })).toHaveAttribute(
      "href",
      "/",
    );
    await expect(main.getByRole("link", { name: "Start a project" })).toHaveAttribute(
      "href",
      "/contact",
    );
    await expect(
      main.getByRole("navigation", { name: "Services" }).getByRole("link", { name: "Automation" }),
    ).toBeVisible();
  });

  test("footer: the tagline once, company links, and the privacy notice in the bottom bar", async ({
    page,
  }) => {
    await page.goto("/");
    const footer = page.getByRole("contentinfo");
    const text = (await footer.textContent()) ?? "";
    expect(text.split("Smart Decisions. Smart Solutions.").length - 1).toBe(1);
    // The headline belongs to the homepage hero; the footer no longer repeats it as a slogan.
    expect(text).not.toContain("We build intelligent software");

    await expect(footer.getByRole("navigation", { name: "Services" }).getByRole("link")).toHaveText(
      [
        "AI Development",
        "Custom Software Development",
        "Web Development",
        "Data Analytics",
        "Automation",
      ],
    );
    const company = footer.getByRole("navigation", { name: "Company" });
    await expect(company.getByRole("link")).toHaveText(["Work", "About AIDIS", "Contact"]);

    // Privacy sits once, in the bottom bar beside the copyright line.
    await expect(footer.getByRole("link", { name: /privacy/i })).toHaveCount(1);
    const privacy = footer.getByRole("link", { name: "Privacy notice", exact: true });
    await expect(privacy).toHaveAttribute("href", "/privacy");
    await expect(footer).toContainText(/© \d{4} AIDIS — AI & Data Intelligence Studio/);
    await expect(footer.locator("a[href^='mailto:']")).toHaveAttribute(
      "href",
      "mailto:aidataintelligencestudio@gmail.com",
    );
    await privacy.click();
    await expect(page).toHaveURL(/\/privacy$/);
    await expect(page.locator("h1:visible")).toHaveText("Privacy information");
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
