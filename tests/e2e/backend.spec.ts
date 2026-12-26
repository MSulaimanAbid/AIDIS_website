/**
 * @file End-to-end checks for the inquiry API and the private admin inbox.
 *
 * What it does: calls POST /api/inquiries directly (create, replay, conflict,
 * validation, rate limit) and drives the admin inbox as the dev Owner and
 * Member users (privacy headers, notes, stage changes, stale-edit refusal,
 * delete, sign out).
 *
 * Why it exists: these are the server rules that protect stored briefs; they
 * must hold no matter what the UI does.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

// A valid brief reused by every test; tests override single fields to make it invalid or unique.
const brief = {
  name: "TEST API Visitor",
  email: "api@example.com",
  service: "analytics",
  message: "TEST: we want a weekly sales summary without manual spreadsheets.",
};

// Random documentation-range address per call, so parallel workers and projects never share a
// rate-limit bucket.
// Input: none. Output: a random "10.x.y.z" address string.
const uniqueAddress = () =>
  `10.${1 + Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${1 + Math.floor(Math.random() * 250)}`;

/**
 * Sends one inquiry to the API.
 *
 * Input: `request`, Playwright's API client; `body`, the JSON to send; `key`, the
 * Idempotency-Key; `address`, the fake client IP sent as x-forwarded-for.
 * Output: a promise of the API response.
 *
 * Why: most API tests send the same kind of request, so this keeps them short.
 */
async function post(request: APIRequestContext, body: unknown, key: string, address: string) {
  return request.post("/api/inquiries", {
    data: body,
    headers: { "Idempotency-Key": key, "x-forwarded-for": address },
  });
}

// API and admin checks don't depend on viewport; run them once.
test.describe("inquiry API", () => {
  test.beforeEach(({}, info) =>
    test.skip(info.project.name !== "desktop", "viewport- and browser-independent"),
  );

  // Proves the API's main answers: 201 on create, 200 on an identical replay, 409 when the
  // same key is reused for a different brief, 422 for bad fields, 400 without a key and
  // 415 for a non-JSON body.
  test("creates, replays, conflicts and validates", async ({ request }) => {
    const address = uniqueAddress();
    const key = `e2e-api-${Date.now()}`;
    // First send: stored, uncached, and given an AID- reference.
    const created = await post(request, brief, key, address);
    expect(created.status()).toBe(201);
    expect(created.headers()["cache-control"]).toContain("no-store");
    const { reference } = await created.json();
    expect(reference).toMatch(/^AID-/);

    // Same key, same body: treated as a retry and returns the original reference.
    const replay = await post(request, brief, key, address);
    expect(replay.status()).toBe(200);
    expect((await replay.json()).reference).toBe(reference);

    // Same key, different body: refused as a conflict.
    const conflict = await post(request, { ...brief, service: "web" }, key, address);
    expect(conflict.status()).toBe(409);

    // Invalid email: refused with a field error naming the email.
    const invalid = await post(request, { ...brief, email: "x" }, `${key}-bad`, address);
    expect(invalid.status()).toBe(422);
    expect((await invalid.json()).fieldErrors).toHaveProperty("email");

    // No Idempotency-Key header at all.
    const noKey = await request.post("/api/inquiries", { data: brief });
    expect(noKey.status()).toBe(400);

    // Plain text instead of JSON.
    const wrongType = await request.post("/api/inquiries", {
      data: "name=x",
      headers: { "Content-Type": "text/plain", "Idempotency-Key": `${key}-type` },
    });
    expect(wrongType.status()).toBe(415);
  });

  // Proves one address can send five new briefs, the sixth is refused with 429 and a
  // Retry-After hint, which protects the inbox from floods.
  test("rate-limits a sixth new inquiry from one address", async ({ request }) => {
    const address = uniqueAddress();
    const base = `e2e-rate-${Date.now()}`;
    // Five different keys, so each counts as a new inquiry rather than a replay.
    for (let i = 0; i < 5; i++) {
      expect((await post(request, brief, `${base}-${i}`, address)).status()).toBe(201);
    }
    const limited = await post(request, brief, `${base}-5`, address);
    expect(limited.status()).toBe(429);
    expect(Number(limited.headers()["retry-after"])).toBeGreaterThan(0);
  });
});

/**
 * Signs in to the admin inbox as one of the development test users.
 *
 * Input: `page`, a Playwright page; `who`, which dev user button to press.
 * Output: a promise that resolves once the "Inquiries" inbox heading shows.
 *
 * Why: inbox tests need a signed-in session; this also checks that the inbox
 * first redirects to sign-in.
 */
async function signIn(page: Page, who: "Dev Owner" | "Dev Member") {
  await page.goto("/admin/inquiries");
  await expect(page).toHaveURL(/\/admin\/sign-in/);
  await page.getByRole("button", { name: new RegExp(`Sign in as ${who}`) }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Inquiries" })).toBeVisible();
}

// The staff inbox where stored briefs are read and worked.
test.describe("private inbox", () => {
  test.beforeEach(({}, info) =>
    test.skip(info.project.name !== "desktop", "viewport- and browser-independent"),
  );

  // Proves the inbox is never cached or indexed by search engines, sends visitors to sign-in,
  // and the sign-in page has no axe violations.
  test("is private, uncached and not indexed", async ({ page, request }) => {
    const res = await request.get("/admin/inquiries", { maxRedirects: 0 });
    expect(res.headers()["cache-control"]).toContain("no-store");
    expect(res.headers()["x-robots-tag"]).toContain("noindex");
    await page.goto("/admin/inquiries");
    await expect(page).toHaveURL(/\/admin\/sign-in/);
    await expect(page.getByRole("heading", { level: 1, name: "Staff sign-in" })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });

  // Proves a Member can add notes and change the stage, that a change made from an outdated
  // copy of the page is refused instead of overwriting newer work, and that Members cannot delete.
  test("a member can work an inquiry; stale edits are refused", async ({ page, request }) => {
    // Create a fresh inquiry through the API so the test owns its data.
    const created = await post(
      request,
      { ...brief, name: "TEST Inbox Flow" },
      `e2e-inbox-${Date.now()}`,
      uniqueAddress(),
    );
    const { reference } = await created.json();

    await signIn(page, "Dev Member");
    // Both the list and the detail page must pass axe.
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.getByRole("link", { name: new RegExp(reference) }).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("TEST Inbox Flow");
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    const detailUrl = page.url();

    // Notes
    await page.getByLabel("Add a note").fill("TEST note: called and left a message.");
    await page.getByRole("button", { name: "Add note" }).click();
    await expect(page.getByText("Note added.")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("TEST note: called and left a message.")).toBeVisible();

    // Open the same page in a second tab (old version), change stage in the first.
    const stalePage = await page.context().newPage();
    await stalePage.goto(detailUrl);
    await page.getByLabel("Move to").selectOption("contacted");
    await page.getByRole("button", { name: "Update stage" }).click();
    await expect(page.getByText("Stage updated.")).toBeVisible({ timeout: 15_000 });

    // The second tab still shows the old version, so its change must be refused.
    await stalePage.getByLabel("Move to").selectOption("qualified");
    await stalePage.getByRole("button", { name: "Update stage" }).click();
    await expect(stalePage.getByText(/changed since you opened it/)).toBeVisible({
      timeout: 15_000,
    });

    // Members don't get owner-only controls.
    await expect(page.getByRole("button", { name: "Delete inquiry" })).toHaveCount(0);
  });

  // Proves an Owner can delete, but only after ticking the confirmation box, and the
  // inquiry then disappears from the list.
  test("an owner can delete an inquiry after confirming", async ({ page, request }) => {
    const created = await post(
      request,
      { ...brief, name: "TEST Delete Me" },
      `e2e-delete-${Date.now()}`,
      uniqueAddress(),
    );
    const { reference } = await created.json();
    await signIn(page, "Dev Owner");
    await page.getByRole("link", { name: new RegExp(reference) }).click();
    // First press without ticking the box: refused with a hint.
    await page.getByRole("button", { name: "Delete inquiry" }).click();
    await expect(page.getByText("Tick the confirmation box")).toBeVisible();
    await page.getByLabel(/Permanently delete this inquiry/).check();
    await page.getByRole("button", { name: "Delete inquiry" }).click();
    await expect(page).toHaveURL(/done=deleted/);
    await expect(page.getByRole("link", { name: new RegExp(reference) })).toHaveCount(0);
  });

  // Proves deleting an inquiry someone else already deleted (two tabs here) lands on the inbox
  // with a clear message instead of a "page not found" screen.
  test("deleting an already deleted inquiry explains it in the inbox", async ({
    page,
    context,
    request,
  }) => {
    const created = await post(
      request,
      { ...brief, name: "TEST Delete Twice" },
      `e2e-delete-twice-${Date.now()}`,
      uniqueAddress(),
    );
    const { reference } = await created.json();
    await signIn(page, "Dev Owner");
    await page.getByRole("link", { name: new RegExp(reference) }).click();
    // Wait until the detail page is open, so its address can be reused.
    await expect(page.getByRole("heading", { level: 1 })).toContainText("TEST Delete Twice");
    // A second tab on the same inquiry, as a second staff member would have.
    const other = await context.newPage();
    await other.goto(page.url());
    await expect(other.getByRole("heading", { level: 1 })).toContainText("TEST Delete Twice");
    // The first tab deletes it.
    await page.getByLabel(/Permanently delete this inquiry/).check();
    await page.getByRole("button", { name: "Delete inquiry" }).click();
    await expect(page).toHaveURL(/done=deleted/);
    // The second tab tries too, from its now out-of-date page.
    await other.getByLabel(/Permanently delete this inquiry/).check();
    await other.getByRole("button", { name: "Delete inquiry" }).click();
    await expect(other).toHaveURL(/\/admin\/inquiries\?error=not-found/);
    await expect(other.getByText("That inquiry no longer exists.")).toBeVisible();
  });

  // Proves signing out really ends the session: the inbox asks for sign-in again.
  test("sign out ends the session", async ({ page }) => {
    await signIn(page, "Dev Member");
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/admin\/sign-in\?signed-out=1/);
    // Going back to the inbox must redirect, not show cached data.
    await page.goto("/admin/inquiries");
    await expect(page).toHaveURL(/\/admin\/sign-in/);
  });
});
