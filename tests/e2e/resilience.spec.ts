import { expect, test, type Page } from "@playwright/test";
import { Pool } from "pg";
import { E2E_DATABASE_URL } from "../../playwright.config";

test.beforeEach(({}, info) => test.skip(info.project.name !== "desktop", "behaviour, not layout"));

async function fillBrief(page: Page, name: string) {
  // Typing before hydration would be lost when React takes over the inputs. The form sits in
  // the closed brief popup until a service card opens it.
  await page.locator("form[data-ready]").waitFor({ state: "attached" });
  await page.locator("#brief a[data-service='automation']").click();
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Email").fill("resilience@example.com");
  await page
    .getByLabel("What would you like to improve?")
    .fill("TEST: courier payments are matched to orders by hand every week.");
}

test("a double click stores one inquiry", async ({ page }, info) => {
  const name = `TEST Double Click ${info.workerIndex}-${Date.now()}`;
  await page.setExtraHTTPHeaders({
    "x-forwarded-for": `10.250.${info.workerIndex % 250}.${Date.now() % 250}`,
  });
  await page.goto("/contact");
  await fillBrief(page, name);
  await page.getByRole("button", { name: "Send project brief" }).dblclick();
  await expect(page.getByText("Thank you — we received your project brief")).toBeVisible();
  const pool = new Pool({ connectionString: E2E_DATABASE_URL, max: 1 });
  try {
    const { rows } = await pool.query("SELECT count(*)::int AS n FROM inquiries WHERE name = $1", [
      name,
    ]);
    expect(rows[0].n).toBe(1);
  } finally {
    await pool.end();
  }
});

test("an outage never shows false success, keeps the draft and retries with the same key", async ({
  page,
}) => {
  const keys: string[] = [];
  let mode: "down" | "network" | "up" = "down";
  await page.route("**/api/inquiries", async (route) => {
    keys.push(route.request().headers()["idempotency-key"]);
    if (mode === "down") {
      return route.fulfill({
        status: 503,
        contentType: "application/json",
        headers: { "Retry-After": "30" },
        body: JSON.stringify({ error: "temporarily_unavailable" }),
      });
    }
    if (mode === "network") return route.abort("connectionreset");
    return route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({ reference: "AID-TEST-0001" }),
    });
  });

  await page.goto("/contact");
  await fillBrief(page, "TEST Outage Visitor");
  const send = page.getByRole("button", { name: /Send project brief|Try sending again/ });

  await send.click();
  await expect(page.getByText("We couldn’t confirm your brief was received")).toBeVisible();
  await expect(page.getByText("Thank you")).toHaveCount(0);
  await expect(page.getByLabel("Name")).toHaveValue("TEST Outage Visitor");

  mode = "network";
  await send.click();
  await expect(page.getByText("We couldn’t confirm your brief was received")).toBeVisible();

  mode = "up";
  await send.click();
  await expect(page.getByText("Thank you — we received your project brief")).toBeVisible();
  expect(keys).toHaveLength(3);
  expect(new Set(keys).size).toBe(1); // unchanged brief → same idempotency key on every retry
});

test("the inbox reveals nothing without a session", async ({ request, page }) => {
  // The sign-in check streams a redirect inside the prerendered shell: the raw response must hold
  // only the redirect, never inquiry data.
  const res = await request.get("/admin/inquiries", { maxRedirects: 0 });
  expect(res.headers()["cache-control"]).toContain("no-store");
  const html = await res.text();
  expect(html).toContain("/admin/sign-in");
  expect(html).not.toMatch(/@example\.com|AID-[0-9A-Z]{4}-/);
  await page.goto("/admin/inquiries");
  await expect(page).toHaveURL(/\/admin\/sign-in/);
});
