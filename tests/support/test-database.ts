/**
 * @file Prepares the throwaway Postgres database the tests run against.
 *
 * What it does: creates the `*_test` database if it is missing, runs the
 * migrations on it and, when asked, empties it and loads the development seed.
 *
 * Why it exists: integration tests (tests/integration/global-setup.ts) and the
 * Playwright tests (tests/e2e/global-setup.ts) both need a real, up-to-date
 * schema, and must never write to the developer's own data.
 */
import { Pool } from "pg";
import { migrate } from "../../db/migrate";
import { seedDevelopment } from "../../db/seed";

/**
 * Creates (if needed) and migrates a throwaway `*_test` database. Never touches dev data.
 *
 * Input: `url`, the connection string of the test database; options `reset`
 * (default false) to also empty every table and reseed the development staff.
 * Output: a promise that resolves once the database is ready; throws if the
 * database name does not end in `_test`.
 *
 * Why: tests need a clean, migrated database, and the name check is a safety
 * guard so a wrong URL can never wipe a real database.
 */
export async function prepareTestDatabase(url: string, { reset = false } = {}) {
  // The database name is the URL path without its leading slash.
  const dbName = new URL(url).pathname.slice(1);
  // Safety guard: refuse anything that is not clearly a test database.
  if (!/^[a-z0-9_]+_test$/.test(dbName)) {
    throw new Error("Tests only run against a database whose name ends in _test");
  }
  // Connect to the built-in "postgres" database, because CREATE DATABASE
  // cannot run while connected to the database being created.
  const adminUrl = new URL(url);
  adminUrl.pathname = "/postgres";
  const admin = new Pool({
    connectionString: adminUrl.toString(),
    max: 1,
    connectionTimeoutMillis: 5_000, // fail fast (e.g. Docker paused) instead of hanging
  });
  try {
    // Create the test database only the first time.
    const exists = await admin.query("SELECT 1 FROM pg_database WHERE datname = $1", [dbName]);
    if (!exists.rowCount) await admin.query(`CREATE DATABASE "${dbName}"`);
  } finally {
    await admin.end();
  }
  const pool = new Pool({ connectionString: url, max: 1, connectionTimeoutMillis: 5_000 });
  try {
    // Bring the schema up to date; the empty callback silences migration logs.
    await migrate(pool, () => {});
    if (reset) {
      // Empty every table and restart id counters, then add the seed staff back.
      await pool.query(
        "TRUNCATE activity, outbox, inquiries, rate_limits, worker_heartbeats, staff RESTART IDENTITY CASCADE",
      );
      await seedDevelopment(pool);
    }
  } finally {
    await pool.end();
  }
}
