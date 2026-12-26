/**
 * @file End-to-end checks for the site shell: header, mobile menu, homepage
 * structure, skip link, footer, 404 page and the axe scan.
 *
 * What it does: loads the homepage and a few other pages on every browser
 * project and checks the parts every page shares, at desktop and phone widths.
 *
 * Why it exists: the shell appears on every page, so a broken header, menu or
 * footer breaks the whole site; these tests guard its structure,
 * accessibility and behaviour.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Projects narrower than 1024px (phones and the 768px tablet) get the compact header and the menu
// dialog; from 1024px the header shows the links inline. Some menu checks run on phones only.
// Input: a Playwright project name. Output: true for the phone projects.
const isPhone = (name: string) => ["mobile", "iphone"].includes(name);
// Input: a Playwright project name. Output: true for every project below 1024px.
const isCompact = (name: string) => ["mobile", "iphone", "tablet"].includes(name);

test.describe("site shell", () => {
  // Proves the homepage has exactly one H1 with the headline, plus header, main and footer
  // landmarks for screen-reader navigation.
  test("home has one H1 with the headline and landmark structure", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveText(/^We build\s*intelligent\s*software\.\s*$/);
    await expect(page.getByRole("banner")).toBeVisible();
    await expect(page.getByRole("main")).toBeVisible();
    await expect(page.getByRole("contentinfo")).toContainText("Smart Decisions. Smart Solutions.");
  });

  // Proves the hero shows the headline, the tagline and two actions: one scrolls to the
  // services preview, the other opens About.
  test("homepage hero: typed headline, tagline and both actions", async ({ page }) => {
    await page.goto("/");
    const hero = page.locator("section[aria-labelledby='hero-title']");
    await expect(hero.locator("h1")).toHaveText(/^We build\s*intelligent\s*software\.\s*$/);
    await expect(hero).toContainText("Smart Decisions. Smart Solutions.");
    await expect(hero.getByRole("link")).toHaveText(["Explore AIDIS", "Who we are"]);
    await hero.getByRole("link", { name: "Explore AIDIS" }).click();
    await expect(page).toHaveURL(/#services$/);
    await expect(page.locator("#services-title")).toBeInViewport();
    await hero.getByRole("link", { name: "Who we are" }).click();
    await expect(page).toHaveURL(/\/about$/);
  });

  // Proves the homepage holds only the hero and five short previews, in order, each linking to
  // its full page, with no contact form or tool list on the homepage itself.
  test("homepage: only previews that lead to the dedicated pages", async ({ page }) => {
    await page.goto("/");
    // Hero and five previews, in order (multi-page correction, 24 Dec 2026).
    // Only top-level sections count; sections nested inside another are skipped.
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

  // Proves keyboard users can jump past the header: the skip link comes first, shows on focus
  // and moves focus to the main content.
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

  // Proves the wide header shows the four links and the contact action, stays fixed at 64px
  // while scrolling, and that each link opens its page and becomes current.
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
    // Let any header movement settle before checking it is still at the top.
    await page.waitForTimeout(400);
    expect(Math.round((await header.boundingBox())!.y)).toBe(0);
    await expect(header.getByRole("link", { name: "Start a project" })).toBeInViewport();

    // Every link opens its own page and becomes the current one.
    const nav = header.getByRole("navigation", { name: "Main" });
    for (const [name, path, title] of [
      ["About", "/about", "We turn complex problems into practical solutions."],
      ["Services", "/services", "We build tools around your workflow."],
      ["Work", "/work", "Explore software built around real problems."],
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

  // Proves narrow screens swap the inline links for a menu button.
  test("below 1024px the header holds the logo and the menu button", async ({ page }, info) => {
    test.skip(!isCompact(info.project.name), "below 1024px");
    await page.goto("/");
    const header = page.getByRole("banner");
    await expect(header.getByRole("button", { name: "Open menu" })).toBeVisible();
    await expect(page.locator("header nav[aria-label='Main']").first()).toBeHidden();
  });

  // Proves the phone menu is a real dialog that reports its open state, closes with Escape
  // or the Close button, and returns focus to the menu button.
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

    // Close with Escape.
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();

    // Open again, then close with the Close button.
    await trigger.click();
    await expect(trigger).toHaveAttribute("data-state", "open"); // icon morphs to an X
    // The X ignores taps for 600ms after opening (the second tap of a double tap lands on it).
    await page.waitForTimeout(650);
    await dialog.getByRole("button", { name: "Close menu" }).click();
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveAttribute("data-state", "closed");
  });

  // Proves a quick double tap opens the menu and keeps it open: the second tap lands on the
  // new Close button and must be ignored, or the menu would flash shut.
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
    // Up to four tries, because a busy machine may deliver the two taps too far apart.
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
      // The taps really were a double tap, so the menu must still be open.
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

  // Proves the phone menu marks the current page, locks page scrolling while open, has no
  // Contact item, and its "Start a project" action opens /contact and closes the menu.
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
    // Input: a menu link's name. Output: a promise of its ::before background colour.
    const marker = (name: string) =>
      dialog
        .getByRole("link", { name, exact: true })
        .evaluate((a) => getComputedStyle(a, "::before").backgroundColor);
    await expect.poll(() => marker("Services")).toBe("rgb(185, 154, 255)");
    expect(await marker("Work")).toBe("rgba(0, 0, 0, 0)");
    // The page behind the open menu cannot scroll.
    await expect(page.locator("html")).toHaveCSS("overflow", "hidden");

    await expect(dialog.getByRole("link", { name: "Contact", exact: true })).toHaveCount(0);
    await dialog.getByRole("link", { name: "Start a project" }).click();
    await expect(page).toHaveURL(/\/contact$/);
    await expect(dialog).toBeHidden();
    await expect(page.locator("html")).not.toHaveCSS("overflow", "hidden");
  });

  // Proves the phone header slides fully out of view while scrolling down, giving more room to
  // read, and slides back on scroll up.
  test("mobile header hides while scrolling down and returns on scroll up", async ({
    page,
  }, info) => {
    test.skip(!isPhone(info.project.name), "phones only (below 768px)");
    await page.goto("/services");
    const header = page.locator("[data-site-header]");
    await expect(header).not.toHaveAttribute("data-hidden");
    // Scroll down in steps; retried until the client scroll handler has hydrated.
    await expect(async () => {
      for (const y of [0, 200, 500, 900]) {
        await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
        await page.waitForTimeout(60);
      }
      await expect(header).toHaveAttribute("data-hidden", "", { timeout: 500 });
    }).toPass();
    await expect(header).toHaveAttribute("data-scrolled", "");
    // It really slides out of view (the attribute only moves it below 768px)…
    // Input: none. Output: a promise of the header's top edge in px (negative = above the screen).
    const top = async () => Math.round((await header.boundingBox())!.y);
    // Fully out of view: the 64px bar and its 2px pixel rule.
    await expect.poll(top).toBeLessThanOrEqual(-64);
    await page.evaluate(() => window.scrollTo({ top: 700, behavior: "instant" }));
    await expect(header).not.toHaveAttribute("data-hidden");
    // …and back.
    await expect.poll(top).toBe(0);
  });

  // Proves a small phone shows the hero's first action on the first screen, without scrolling.
  test("first action is visible at 360×740 without scrolling", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "phone layout, checked once");
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/");
    await expect(
      page.getByRole("main").getByRole("link", { name: "Explore AIDIS" }),
    ).toBeInViewport();
  });

  // Proves the homepage fits the narrowest common phone width with no sideways scrolling.
  test("no horizontal overflow at 320px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto("/");
    // How many CSS px the page is wider than the window (0 or less means it fits).
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  // Proves an unknown URL returns a real 404 status and a page that helps visitors move on
  // (home, contact and service links) instead of a dead end.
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

  // Proves the footer shows the tagline exactly once, the service and company links, one
  // privacy link that works, the copyright line and the contact email.
  test("footer: the tagline once, company links, and the privacy notice in the bottom bar", async ({
    page,
  }) => {
    await page.goto("/");
    const footer = page.getByRole("contentinfo");
    const text = (await footer.textContent()) ?? "";
    // Splitting on the tagline gives one more piece than the number of times it appears.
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
    // Proves the homepage and the 404 page pass axe's automatic WCAG A/AA checks.
    test(`no axe WCAG A/AA violations on ${path}`, async ({ page }) => {
      // Reduced motion, so axe scans the settled page rather than mid-animation states.
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(path);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    });
  }
});
