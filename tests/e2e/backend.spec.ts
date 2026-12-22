import AxeBuilder from "@axe-core/playwright";
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

const brief = {
  name: "TEST API Visitor",
  email: "api@example.com",
  service: "analytics",
  message: "TEST: we want a weekly sales summary without manual spreadsheets.",
};

// Random documentation-range address per call, so parallel workers and projects never share a
// rate-limit bucket.
const uniqueAddress = () =>
  `10.${1 + Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${1 + Math.floor(Math.random() * 250)}`;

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

  test("creates, replays, conflicts and validates", async ({ request }) => {
    const address = uniqueAddress();
    const key = `e2e-api-${Date.now()}`;
    const created = await post(request, brief, key, address);
    expect(created.status()).toBe(201);
    expect(created.headers()["cache-control"]).toContain("no-store");
    const { reference } = await created.json();
    expect(reference).toMatch(/^AID-/);

    const replay = await post(request, brief, key, address);
    expect(replay.status()).toBe(200);
    expect((await replay.json()).reference).toBe(reference);

    const conflict = await post(request, { ...brief, service: "web" }, key, address);
    expect(conflict.status()).toBe(409);

    const invalid = await post(request, { ...brief, email: "x" }, `${key}-bad`, address);
    expect(invalid.status()).toBe(422);
    expect((await invalid.json()).fieldErrors).toHaveProperty("email");

    const noKey = await request.post("/api/inquiries", { data: brief });
    expect(noKey.status()).toBe(400);

    const wrongType = await request.post("/api/inquiries", {
      data: "name=x",
      headers: { "Content-Type": "text/plain", "Idempotency-Key": `${key}-type` },
    });
    expect(wrongType.status()).toBe(415);
  });

  test("rate-limits a sixth new inquiry from one address", async ({ request }) => {
    const address = uniqueAddress();
    const base = `e2e-rate-${Date.now()}`;
    for (let i = 0; i < 5; i++) {
      expect((await post(request, brief, `${base}-${i}`, address)).status()).toBe(201);
    }
    const limited = await post(request, brief, `${base}-5`, address);
    expect(limited.status()).toBe(429);
    expect(Number(limited.headers()["retry-after"])).toBeGreaterThan(0);
  });
});

async function signIn(page: Page, who: "Dev Owner" | "Dev Member") {
  await page.goto("/admin/inquiries");
  await expect(page).toHaveURL(/\/admin\/sign-in/);
  await page.getByRole("button", { name: new RegExp(`Sign in as ${who}`) }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Inquiries" })).toBeVisible();
}

test.describe("private inbox", () => {
  test.beforeEach(({}, info) =>
    test.skip(info.project.name !== "desktop", "viewport- and browser-independent"),
  );

  test("is private, uncached and not indexed", async ({ page, request }) => {
    const res = await request.get("/admin/inquiries", { maxRedirects: 0 });
    expect(res.headers()["cache-control"]).toContain("no-store");
    expect(res.headers()["x-robots-tag"]).toContain("noindex");
    await page.goto("/admin/inquiries");
    await expect(page).toHaveURL(/\/admin\/sign-in/);
    await expect(page.getByRole("heading", { level: 1, name: "Staff sign-in" })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });

  test("a member can work an inquiry; stale edits are refused", async ({ page, request }) => {
    const created = await post(
      request,
      { ...brief, name: "TEST Inbox Flow" },
      `e2e-inbox-${Date.now()}`,
      uniqueAddress(),
    );
    const { reference } = await created.json();

    await signIn(page, "Dev Member");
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

    await stalePage.getByLabel("Move to").selectOption("qualified");
    await stalePage.getByRole("button", { name: "Update stage" }).click();
    await expect(stalePage.getByText(/changed since you opened it/)).toBeVisible({
      timeout: 15_000,
    });

    // Members don't get owner-only controls.
    await expect(page.getByRole("button", { name: "Delete inquiry" })).toHaveCount(0);
  });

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
    await page.getByRole("button", { name: "Delete inquiry" }).click();
    await expect(page.getByText("Tick the confirmation box")).toBeVisible();
    await page.getByLabel(/Permanently delete this inquiry/).check();
    await page.getByRole("button", { name: "Delete inquiry" }).click();
    await expect(page).toHaveURL(/done=deleted/);
    await expect(page.getByRole("link", { name: new RegExp(reference) })).toHaveCount(0);
  });

  test("sign out ends the session", async ({ page }) => {
    await signIn(page, "Dev Member");
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/admin\/sign-in\?signed-out=1/);
    await page.goto("/admin/inquiries");
    await expect(page).toHaveURL(/\/admin\/sign-in/);
  });
});
