/**
 * @file End-to-end checks that the contact form and admin inbox fail safely.
 *
 * What it does: sends briefs with a double click and during a simulated
 * outage, and requests the admin inbox without signing in.
 *
 * Why it exists: a visitor must never see a false "sent" message, never lose
 * their draft and never create duplicate inquiries; and private inquiry data
 * must never leak to someone who is not signed in.
 */
import { expect, test, type Page } from "@playwright/test";
import { Pool } from "pg";
import { E2E_DATABASE_URL } from "../../playwright.config";

// These tests check behaviour, not layout, so running them on one browser size is enough.
test.beforeEach(({}, info) => test.skip(info.project.name !== "desktop", "behaviour, not layout"));

/**
 * Opens the automation brief popup and fills in a valid brief.
 *
 * Input: `page`, the Playwright page on /contact; `name`, the visitor name to type.
 * Output: a promise that resolves once the form is filled (not sent).
 *
 * Why: every test here needs the same filled-in form before it starts.
 */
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

// Proves a double click on "Send" stores the brief only once, so impatient visitors
// cannot create duplicate inquiries.
test("a double click stores one inquiry", async ({ page }, info) => {
  // A unique name lets the database query find exactly this test's rows.
  const name = `TEST Double Click ${info.workerIndex}-${Date.now()}`;
  // A unique fake client IP per run keeps this test clear of the form's rate limit.
  await page.setExtraHTTPHeaders({
    "x-forwarded-for": `10.250.${info.workerIndex % 250}.${Date.now() % 250}`,
  });
  await page.goto("/contact");
  await fillBrief(page, name);
  await page.getByRole("button", { name: "Send project brief" }).dblclick();
  // Allow for a slow server: the form itself waits up to 15 s for a reply.
  await expect(page).toHaveURL(/\/thank-you\?ref=AID-[0-9A-Z]{4}-[0-9A-Z]{4}$/, {
    timeout: 15_000,
  });
  await expect(page.getByText("We received your project brief", { exact: true })).toBeVisible();
  // Count the stored rows directly in the database rather than trusting the UI.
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

// Proves that during a server outage or network drop the form shows an honest error,
// keeps what the visitor typed, and retries with the same Idempotency-Key so the
// eventual success cannot store a duplicate.
test("an outage never shows false success, keeps the draft and retries with the same key", async ({
  page,
}) => {
  const keys: string[] = [];
  // Which failure the fake API simulates on the next request.
  let mode: "down" | "network" | "up" = "down";
  // Replace the real API with a fake that records each request's key and answers per `mode`.
  await page.route("**/api/inquiries", async (route) => {
    keys.push(route.request().headers()["idempotency-key"]);
    if (mode === "down") {
      // Server up but unavailable (503).
      return route.fulfill({
        status: 503,
        contentType: "application/json",
        headers: { "Retry-After": "30" },
        body: JSON.stringify({ error: "temporarily_unavailable" }),
      });
    }
    // Connection lost before any reply.
    if (mode === "network") return route.abort("connectionreset");
    // Server recovered: the brief is stored.
    return route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({ reference: "AID-TEST-0001" }),
    });
  });

  await page.goto("/contact");
  await fillBrief(page, "TEST Outage Visitor");
  // The button label changes to "Try sending again" after a failure, so match both.
  const send = page.getByRole("button", { name: /Send project brief|Try sending again/ });

  // 1) Server unavailable: error shown, no success, draft kept.
  await send.click();
  await expect(page.getByText("We couldn’t confirm your brief was received")).toBeVisible();
  await expect(page.getByText("Thank you")).toHaveCount(0);
  await expect(page.getByLabel("Name")).toHaveValue("TEST Outage Visitor");

  // 2) Network drop: still an honest error.
  mode = "network";
  await send.click();
  await expect(page.getByText("We couldn’t confirm your brief was received")).toBeVisible();

  // 3) Server back: success.
  mode = "up";
  await send.click();
  // Only now, with the save confirmed, does the Thank-you page open.
  await expect(page).toHaveURL(/\/thank-you\?ref=AID-TEST-0001$/, { timeout: 15_000 });
  await expect(page.getByText("We received your project brief", { exact: true })).toBeVisible();
  expect(keys).toHaveLength(3);
  expect(new Set(keys).size).toBe(1); // unchanged brief → same idempotency key on every retry
});

// Proves the admin inbox leaks no inquiry data to a visitor who is not signed in,
// neither in the raw HTML nor after the browser follows the redirect.
test("the inbox reveals nothing without a session", async ({ request, page }) => {
  // The sign-in check streams a redirect inside the prerendered shell: the raw response must hold
  // only the redirect, never inquiry data.
  const res = await request.get("/admin/inquiries", { maxRedirects: 0 });
  // The page must not be cached, or a shared cache could serve private data.
  expect(res.headers()["cache-control"]).toContain("no-store");
  const html = await res.text();
  expect(html).toContain("/admin/sign-in");
  // No test email addresses and no inquiry reference numbers in the response.
  expect(html).not.toMatch(/@example\.com|AID-[0-9A-Z]{4}-/);
  await page.goto("/admin/inquiries");
  await expect(page).toHaveURL(/\/admin\/sign-in/);
});
