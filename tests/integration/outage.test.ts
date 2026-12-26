/**
 * @file Integration test for the inquiry API when the database is down.
 *
 * What it does: points DATABASE_URL at a port where nothing listens, then
 * calls the POST handler of app/api/inquiries/route directly.
 *
 * Why it exists: during an outage the visitor must get an honest "try again
 * later" (503), never a false success and never internal details such as
 * hosts or driver errors.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";

/*
 * Database outage: nothing listens on the configured port. The API must answer 503 with a
 * Retry-After header and a generic body — never a false success, never internal details.
 */
// Set the broken URL before the route is imported, so its pool uses it.
beforeAll(() => {
  process.env.DATABASE_URL = "postgres://aidis:wrong@127.0.0.1:1/aidis_outage_test";
});
// Close the shared pool the app keeps on globalThis (if it was created) so Vitest can exit.
afterAll(async () => {
  const pool = (globalThis as { aidisPool?: { end(): Promise<void> } }).aidisPool;
  await pool?.end();
});

// One request is enough: any database call fails while it is down.
describe("inquiry API during a database outage", () => {
  // Proves the response is 503 + Retry-After + no-store, with a body that leaks nothing.
  it("returns 503 without leaking internals", async () => {
    // Imported here, after beforeAll, so the route reads the broken DATABASE_URL.
    const { POST } = await import("@/app/api/inquiries/route");
    const res = await POST(
      new Request("http://localhost/api/inquiries", {
        method: "POST",
        headers: { "content-type": "application/json", "idempotency-key": "outage-key-0001" },
        body: JSON.stringify({
          name: "TEST Outage",
          email: "outage@example.com",
          service: "web",
          message: "TEST: this inquiry is sent while the database is unreachable.",
        }),
      }),
    );
    expect(res.status).toBe(503);
    expect(res.headers.get("retry-after")).toBe("30");
    expect(res.headers.get("cache-control")).toBe("no-store");
    const body = await res.text();
    expect(JSON.parse(body)).toEqual({ error: "temporarily_unavailable" });
    // No connection error, address or database name may appear in the body.
    expect(body).not.toMatch(/ECONNREFUSED|127\.0\.0\.1|postgres/i);
  });
});
