import { afterAll, beforeAll, describe, expect, it } from "vitest";

/*
 * Database outage: nothing listens on the configured port. The API must answer 503 with a
 * Retry-After header and a generic body — never a false success, never internal details.
 */
beforeAll(() => {
  process.env.DATABASE_URL = "postgres://aidis:wrong@127.0.0.1:1/aidis_outage_test";
});
afterAll(async () => {
  const pool = (globalThis as { aidisPool?: { end(): Promise<void> } }).aidisPool;
  await pool?.end();
});

describe("inquiry API during a database outage", () => {
  it("returns 503 without leaking internals", async () => {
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
    expect(body).not.toMatch(/ECONNREFUSED|127\.0\.0\.1|postgres/i);
  });
});
