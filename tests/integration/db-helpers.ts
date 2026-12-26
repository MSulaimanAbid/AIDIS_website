/**
 * @file Shared helpers for the integration tests.
 *
 * What it does: holds the test database URL, opens connection pools, resets
 * the database to a known state and provides a valid inquiry payload.
 *
 * Why it exists: every integration test file needs the same setup, so it lives
 * in one place instead of being copied into each test.
 */
import { Pool } from "pg";
import { seedDevelopment } from "@/db/seed";

/** Test database connection string; TEST_DATABASE_URL overrides the local default. */
export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  "postgres://aidis:aidis_local_password@localhost:5432/aidis_test";

/**
 * Opens a connection pool to the test database.
 *
 * Input: none.
 * Output: a new `pg` Pool (up to 10 connections, 5 s connect timeout).
 *
 * Why: each test file needs its own pool to run queries; the short timeout
 * makes tests fail fast when the database is not running.
 */
export function testPool() {
  return new Pool({ connectionString: TEST_DATABASE_URL, max: 10, connectionTimeoutMillis: 5_000 });
}

/**
 * Empties every table and reloads the development seed.
 *
 * Input: `pool`, a pool connected to the test database.
 * Output: the ids of the seeded staff, `{ ownerId, memberId }`.
 *
 * Why: each test starts from the same clean state, and the staff ids are
 * needed for actions such as assigning an owner or adding a note.
 */
export async function resetDatabase(pool: Pool) {
  // RESTART IDENTITY resets id counters; CASCADE clears rows that reference these tables.
  await pool.query(
    "TRUNCATE activity, outbox, inquiries, rate_limits, worker_heartbeats, staff RESTART IDENTITY CASCADE",
  );
  await seedDevelopment(pool);
  const { rows } = await pool.query<{ id: string; idp_subject: string }>(
    "SELECT id, idp_subject FROM staff",
  );
  // Map each seeded login subject ("dev:owner", "dev:member") to its staff id.
  const bySubject = Object.fromEntries(rows.map((r) => [r.idp_subject, r.id]));
  return { ownerId: bySubject["dev:owner"], memberId: bySubject["dev:member"] };
}

/** An inquiry that passes validation, used as the default body in tests. */
export const validPayload = {
  name: "Test Visitor",
  email: "visitor@example.com",
  company: "Example Test Co",
  service: "automation",
  message: "TEST inquiry — we want to automate order confirmation checks.",
};
