/**
 * @file Integration tests for storing a submitted inquiry (submitInquiry).
 *
 * What it does: sends inquiries to the real server function and checks what
 * ends up in the inquiries, activity and outbox tables.
 *
 * Why it exists: idempotent retries, race safety, all-or-nothing transactions
 * and rate limits depend on Postgres itself, so they are tested against a real
 * database rather than mocks.
 */
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { submitInquiry } from "@/lib/server/inquiries";
import { resetDatabase, testPool, validPayload } from "./db-helpers";

const pool = testPool();
// Close the pool after the file so Vitest can exit.
afterAll(() => pool.end());
// Every test starts with empty tables.
beforeEach(() => resetDatabase(pool));

/**
 * Submits an inquiry with the given key.
 *
 * Input: `requestKey`, the Idempotency-Key; `payload`, the body (defaults to a
 * valid one); `address`, the client IP used for rate limiting.
 * Output: the promise returned by submitInquiry (the outcome object).
 *
 * Why: keeps each test short by filling in the usual arguments.
 */
const submit = (requestKey: string, payload: unknown = validPayload, address = "203.0.113.1") =>
  submitInquiry({ payload, requestKey, clientAddress: address }, { pool });

/**
 * Counts the rows in the three tables a submission writes to.
 *
 * Input: none.
 * Output: `{ inquiries, activity, outbox }` row counts.
 *
 * Why: lets tests check exactly what was stored (or that nothing was).
 */
async function counts() {
  const { rows } = await pool.query<{ inquiries: number; activity: number; outbox: number }>(
    `SELECT (SELECT count(*)::int FROM inquiries) AS inquiries,
            (SELECT count(*)::int FROM activity) AS activity,
            (SELECT count(*)::int FROM outbox) AS outbox`,
  );
  return rows[0];
}

// Covers storing, retries, races, rollback, validation, spam and rate limits.
describe("submitInquiry", () => {
  // Proves a new inquiry writes its row, a "created" event and one pending notification.
  it("stores the inquiry, its created event and one pending notification together", async () => {
    const result = await submit("key-create-0001");
    expect(result.kind).toBe("created");
    // Narrow the type so `reference` can be read below.
    if (result.kind !== "created") return;
    expect(result.reference).toMatch(/^AID-[0-9A-Z]{4}-[0-9A-Z]{4}$/);
    expect(await counts()).toEqual({ inquiries: 1, activity: 1, outbox: 1 });
    const { rows } = await pool.query("SELECT stage, service, company FROM inquiries");
    expect(rows[0]).toEqual({ stage: "new", service: "automation", company: "Example Test Co" });
    const outbox = await pool.query("SELECT state, event_type FROM outbox");
    expect(outbox.rows[0]).toEqual({ state: "pending", event_type: "inquiry.notify" });
  });

  // Proves an identical retry (same key, same body after trimming) is a duplicate, not a new row.
  it("returns the original reference for a retry with the same key and body", async () => {
    const first = await submit("key-dup-00001");
    // Extra spaces around the name still count as the same body.
    const again = await submit("key-dup-00001", { ...validPayload, name: "  Test Visitor " });
    expect(again).toEqual({
      kind: "duplicate",
      reference: (first as { reference: string }).reference,
    });
    expect((await counts()).inquiries).toBe(1);
  });

  // Proves reusing a key with a different body is refused as a conflict.
  it("rejects a reused key with a different body", async () => {
    await submit("key-conflict-1");
    const changed = await submit("key-conflict-1", { ...validPayload, service: "web" });
    expect(changed).toEqual({ kind: "conflict" });
    expect((await counts()).inquiries).toBe(1);
  });

  // Proves six parallel identical requests still store only one inquiry.
  it("creates exactly one record when the same request arrives concurrently", async () => {
    const results = await Promise.all(Array.from({ length: 6 }, () => submit("key-race-00001")));
    const refs = new Set(results.map((r) => (r as { reference: string }).reference));
    expect(results.every((r) => r.kind === "created" || r.kind === "duplicate")).toBe(true);
    // All of them must point at the same reference.
    expect(refs.size).toBe(1);
    expect(await counts()).toEqual({ inquiries: 1, activity: 1, outbox: 1 });
  });

  // Proves the submission is one transaction: if the outbox insert fails, nothing is kept.
  it("persists nothing when a later write in the transaction fails", async () => {
    // Add a temporary trigger that makes every outbox insert fail.
    await pool.query(`CREATE OR REPLACE FUNCTION test_fail_outbox() RETURNS trigger AS $$
      BEGIN RAISE EXCEPTION 'simulated outbox failure'; END $$ LANGUAGE plpgsql`);
    await pool.query(
      "CREATE TRIGGER test_fail_outbox BEFORE INSERT ON outbox FOR EACH ROW EXECUTE FUNCTION test_fail_outbox()",
    );
    try {
      await expect(submit("key-rollback-1")).rejects.toThrow(/simulated outbox failure/);
      expect(await counts()).toEqual({ inquiries: 0, activity: 0, outbox: 0 });
    } finally {
      // Always remove the trigger so later tests are not affected.
      await pool.query("DROP TRIGGER test_fail_outbox ON outbox");
      await pool.query("DROP FUNCTION test_fail_outbox()");
    }
  });

  // Proves invalid input returns per-field errors and stores nothing.
  it("returns field errors without storing invalid input", async () => {
    const result = await submit("key-invalid-1", { ...validPayload, email: "nope", message: "x" });
    expect(result.kind).toBe("invalid");
    if (result.kind === "invalid") {
      expect(Object.keys(result.fieldErrors).sort()).toEqual(["email", "message"]);
    }
    expect((await counts()).inquiries).toBe(0);
  });

  // Proves a filled honeypot field (only bots fill it) is dropped without storing.
  it("silently drops honeypot submissions", async () => {
    const result = await submitInquiry(
      {
        payload: validPayload,
        requestKey: "key-spam-0001",
        clientAddress: "x",
        honeypot: "http://spam",
      },
      { pool },
    );
    expect(result.kind).toBe("spam");
    expect((await counts()).inquiries).toBe(0);
  });

  // Proves the per-address limit (5 new inquiries here) blocks new sends but not retries.
  it("rate-limits new submissions per address but not retries of a stored one", async () => {
    for (let i = 0; i < 5; i++) expect((await submit(`key-rate-000${i}`)).kind).toBe("created");
    const limited = await submit("key-rate-0005");
    expect(limited.kind).toBe("rate-limited");
    if (limited.kind === "rate-limited") expect(limited.retryAfterSeconds).toBeGreaterThan(0);
    // A retry of an already stored inquiry still succeeds as a duplicate.
    expect((await submit("key-rate-0000")).kind).toBe("duplicate");
    // A different address has its own limit.
    expect((await submit("key-rate-other", validPayload, "203.0.113.99")).kind).toBe("created");
  });
});
