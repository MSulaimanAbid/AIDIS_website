import { Pool } from "pg";
import { migrate } from "../../db/migrate";
import { seedDevelopment } from "../../db/seed";

/** Creates (if needed) and migrates a throwaway `*_test` database. Never touches dev data. */
export async function prepareTestDatabase(url: string, { reset = false } = {}) {
  const dbName = new URL(url).pathname.slice(1);
  if (!/^[a-z0-9_]+_test$/.test(dbName)) {
    throw new Error("Tests only run against a database whose name ends in _test");
  }
  const adminUrl = new URL(url);
  adminUrl.pathname = "/postgres";
  const admin = new Pool({
    connectionString: adminUrl.toString(),
    max: 1,
    connectionTimeoutMillis: 5_000, // fail fast (e.g. Docker paused) instead of hanging
  });
  try {
    const exists = await admin.query("SELECT 1 FROM pg_database WHERE datname = $1", [dbName]);
    if (!exists.rowCount) await admin.query(`CREATE DATABASE "${dbName}"`);
  } finally {
    await admin.end();
  }
  const pool = new Pool({ connectionString: url, max: 1, connectionTimeoutMillis: 5_000 });
  try {
    await migrate(pool, () => {});
    if (reset) {
      await pool.query(
        "TRUNCATE activity, outbox, inquiries, rate_limits, worker_heartbeats, staff RESTART IDENTITY CASCADE",
      );
      await seedDevelopment(pool);
    }
  } finally {
    await pool.end();
  }
}
