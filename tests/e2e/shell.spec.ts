import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Projects narrower than the md breakpoint (768px) get the compact header and the menu dialog;
// from 768px (the tablet project included) the header shows the links inline.
const isPhone = (name: string) => ["mobile", "iphone"].includes(name);

test.describe("site shell", () => {
  test("home has one H1 with the headline and landmark structure", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveText(/^Your Business\.\s*Smarter with AI\.$/);
    await expect(page.getByRole("banner")).toBeVisible();
    await expect(page.getByRole("main")).toBeVisible();
    await expect(page.getByRole("contentinfo")).toContainText("Smart Decisions. Smart Solutions.");
  });

  test("homepage hero: headline, order review excerpt and both actions", async ({ page }) => {
    await page.goto("/");
    const hero = page.locator("section[aria-labelledby='hero-title']");
    await expect(hero.locator("h1")).toHaveText(/^Your Business\.\s*Smarter with AI\.$/);
    await expect(hero).toContainText(
      "AIDIS builds AI assistants, internal tools, websites, dashboards and automations for startups, online retailers and growing businesses in Pakistan.",
    );
    // No label pill above the headline and no capability chip line under it.
    await expect(hero).not.toContainText("AI & Data Intelligence Studio · Pakistan");
    await expect(hero.locator("nav")).toHaveCount(0);
    // The official tagline sits above the headline in the first screen.
    await expect(
      hero.getByText("Smart Decisions. Smart Solutions.", { exact: true }),
    ).toBeVisible();
    await expect(hero.getByRole("link")).toHaveText([
      "Discuss a project",
      "See our work",
      "Open the demo",
    ]);

    // The order review excerpt, computed from the demo's fictional sample data. The two orders
    // that need a person come first; phones (below 640px) show three rows.
    const excerpt = hero.locator("figure");
    await expect(excerpt.locator("figcaption")).toHaveText("Order payment review");
    await expect(excerpt).toContainText("10 matched · 2 to review");
    const rows = excerpt.locator("li");
    await expect(rows).toHaveCount(4);
    const expected = [
      ["Order 1042", "PKR 4,500", "Short by PKR 500"],
      ["Order 1043", "PKR 2,000", "No payment record"],
      ["Order 1040", "PKR 1,000", "Matched"],
      ["Order 1041", "PKR 1,000", "Matched"],
    ];
    for (const [i, texts] of expected.entries()) {
      for (const text of texts) await expect(rows.nth(i)).toContainText(text);
    }
    if (page.viewportSize()!.width < 640) await expect(rows.nth(3)).toBeHidden();
    else await expect(rows.nth(3)).toBeVisible();
    await expect(excerpt).toContainText("Prototype · fictional data");
    await expect(excerpt.getByRole("link", { name: "Open the demo" })).toHaveAttribute(
      "href",
      "/services/automation#example",
    );
    // Only an excerpt: the live demo stays on /services/automation.
    await expect(page.locator("#order-review-title")).toHaveCount(0);

    await hero.getByRole("link", { name: "See our work" }).click();
    await expect(page).toHaveURL(/#work$/);
    await expect(page.locator("#work-title")).toBeInViewport();
    await expect(page.locator("#services").getByRole("link")).toHaveCount(6); // 5 cards + "All services"
    await hero.getByRole("link", { name: "Discuss a project" }).click();
    await expect(page).toHaveURL(/\/contact$/);
  });

  test("homepage: seven sections, services as cards, featured prototypes, tools", async ({
    page,
  }) => {
    await page.goto("/");
    // Seven sections, in order (client decision, Dec 2026).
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
      "stack-title",
      "about-strip-title",
      "invite-title",
    ]);

    // Featured prototypes: the three published projects, labelled as fictional-data prototypes,
    // each opening its live demo and naming the problem it solves.
    const work = page.locator("#work");
    await expect(work.locator("li h3")).toHaveText(["ScentHunt", "BookFlow", "Retail analytics"]);
    await expect(work.locator("li")).toHaveCount(3);
    for (const slug of ["scenthunt", "bookflow", "retail-analytics"]) {
      await expect(work.locator(`a[href='/work/${slug}#demo']`)).toHaveCount(1);
    }
    await expect(work.getByText("Problem it solves.")).toHaveCount(3);
    await expect(work.getByText("Interactive prototype · fictional data")).toHaveCount(3);

    // Tools: exactly the company profile's list, nothing more.
    await expect(page.locator("section[aria-labelledby='stack-title'] dd span")).toHaveText([
      "Python",
      "SQL",
      "FastAPI",
      "Flask",
      "Next.js",
      "Docker",
      "Power BI",
    ]);
    await expect(
      page.locator("section[aria-labelledby='about-strip-title']").getByRole("link", {
        name: "More about AIDIS",
      }),
    ).toHaveAttribute("href", "/about");

    const services = page.locator("#services");
    await expect(services.getByRole("heading", { level: 2 })).toHaveText("What AIDIS builds");
    await expect(services.getByRole("link", { name: "All services" })).toHaveAttribute(
      "href",
      "/services",
    );
    await expect(services.locator("ul > li h3")).toHaveText([
      "AI Development",
      "Custom Software Development",
      "Web Development",
      "Data Analytics",
      "Automation",
    ]);
    await expect(services.locator("ul > li span[aria-hidden=true]")).toHaveText([
      "01",
      "02",
      "03",
      "04",
      "05",
    ]);

    const invite = page.locator("section[aria-labelledby='invite-title']");
    await expect(invite.getByRole("heading", { level: 2 })).toHaveText(
      "What task takes your team the most time?",
    );
    await expect(invite.getByRole("link", { name: "Tell us about one task" })).toHaveAttribute(
      "href",
      "/contact",
    );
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

  test("from 768px the header shows the links inline and the contact action", async ({
    page,
  }, info) => {
    test.skip(isPhone(info.project.name), "768px and wider");
    await page.goto("/");
    const header = page.getByRole("banner");
    await expect(header.getByRole("navigation", { name: "Main" }).getByRole("link")).toHaveText([
      "Home",
      "About",
      "Services",
      "Work",
    ]);
    await expect(header.getByRole("link", { name: "Discuss a project" })).toBeVisible();
    await expect(header.getByRole("button", { name: "Open menu" })).toBeHidden();
    await expect(header.getByRole("link", { name: "Home", exact: true })).toHaveAttribute(
      "aria-current",
      "page",
    );
    // No capsule and no sliding pill behind the links.
    await expect(page.locator(".nav-glass, .nav-pill")).toHaveCount(0);

    // Compact 64px bar, transparent at the top of the page…
    const frost = () => header.evaluate((h) => Number(getComputedStyle(h, "::before").opacity));
    expect(Math.round((await header.boundingBox())!.height)).toBe(64);
    await expect(header).not.toHaveAttribute("data-scrolled");
    expect(await frost()).toBe(0);
    // …fixed and frosted once the page scrolls, and from 768px it never hides.
    await page.mouse.wheel(0, 1200);
    await expect(header).toHaveAttribute("data-scrolled", "");
    await expect.poll(frost).toBe(1);
    await page.waitForTimeout(400); // longer than the phone header's 300ms slide
    expect(Math.round((await header.boundingBox())!.y)).toBe(0);
    await expect(header.getByRole("link", { name: "Discuss a project" })).toBeInViewport();
  });

  test("on /contact the header's contact action shows as the current page", async ({
    page,
  }, info) => {
    test.skip(isPhone(info.project.name), "768px and wider");
    await page.goto("/contact");
    const header = page.getByRole("banner");
    await expect(header.getByRole("link", { name: "Discuss a project" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    for (const name of ["Home", "About", "Services", "Work"]) {
      await expect(header.getByRole("link", { name, exact: true })).not.toHaveAttribute(
        "aria-current",
      );
    }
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

  test("mobile menu lists Contact, locks page scroll and closes on navigation", async ({
    page,
  }, info) => {
    test.skip(!isPhone(info.project.name), "phones only (below 768px)");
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
    // The current row carries the marker bar; the others do not.
    const marker = (name: string) =>
      dialog
        .getByRole("link", { name, exact: true })
        .evaluate((a) => Number(getComputedStyle(a, "::before").opacity));
    await expect.poll(() => marker("Services")).toBe(1);
    expect(await marker("Work")).toBe(0);
    await expect(page.locator("html")).toHaveCSS("overflow", "hidden");

    await dialog.getByRole("link", { name: "Contact", exact: true }).click();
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
    await expect.poll(top).toBe(-64);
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
    const main = page.getByRole("main");
    await expect(main.getByRole("link", { name: "Back to the homepage" })).toHaveAttribute(
      "href",
      "/",
    );
    await expect(main.getByRole("link", { name: "Discuss a project" })).toHaveAttribute(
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
    expect(text).not.toContain("Smarter with AI");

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
