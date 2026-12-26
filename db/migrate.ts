/**
 * @file Applies the SQL migrations in db/migrations to a database.
 *
 * What it does: runs each not-yet-applied `NNN_name.sql` file in order and
 * records it in the `schema_migrations` table.
 *
 * Why it exists: keeps every database (local, test, Neon branches) on the same
 * schema with a simple, forward-only migration runner and no extra library.
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { Pool } from "pg";

/** Folder holding the migration files, resolved from the directory the command runs in. */
const MIGRATIONS_DIR = path.join(process.cwd(), "db", "migrations");

/**
 * Applies pending `db/migrations/NNN_name.sql` files in filename order.
 *
 * Input: `pool`, a pg connection pool; `log`, optional function that receives a
 * line per applied file (defaults to console.log).
 * Output: a promise that resolves when all pending migrations are applied;
 * throws `Migration <file> failed: …` if one fails (that file is rolled back).
 *
 * Why: each file runs in its own transaction and is recorded in
 * `schema_migrations`; an advisory lock stops concurrent runners. Migrations are
 * forward-only: write a new file to change the schema.
 */
export async function migrate(pool: Pool, log: (msg: string) => void = console.log) {
  // One dedicated connection, because the advisory lock belongs to the session.
  const client = await pool.connect();
  try {
    // Wait for any other migration runner to finish (727001 is this app's lock id).
    await client.query("SELECT pg_advisory_lock(727001)");
    // The bookkeeping table: one row per applied migration file.
    await client.query(
      `CREATE TABLE IF NOT EXISTS schema_migrations (
         name text PRIMARY KEY,
         applied_at timestamptz NOT NULL DEFAULT now()
       )`,
    );
    const applied = new Set(
      (await client.query<{ name: string }>("SELECT name FROM schema_migrations")).rows.map(
        (r) => r.name,
      ),
    );
    // Only files named like 001_init.sql; sorting by name gives the run order.
    const files = (await readdir(MIGRATIONS_DIR)).filter((f) => /^\d+_.+\.sql$/.test(f)).sort();
    for (const file of files) {
      if (applied.has(file)) continue;
      const sql = await readFile(path.join(MIGRATIONS_DIR, file), "utf8");
      // The migration and its record commit together, or not at all.
      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [file]);
        await client.query("COMMIT");
        log(`applied ${file}`);
      } catch (error) {
        await client.query("ROLLBACK");
        throw new Error(`Migration ${file} failed: ${(error as Error).message}`);
      }
    }
  } finally {
    // Release the lock even on failure; ignore errors if the connection is already broken.
    await client.query("SELECT pg_advisory_unlock(727001)").catch(() => {});
    client.release();
  }
}
