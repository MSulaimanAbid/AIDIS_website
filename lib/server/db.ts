/**
 * @file The app's PostgreSQL connection pool and transaction helpers.
 *
 * What it does: creates one shared pool, runs a function inside a transaction,
 * and recognises "database unavailable" errors.
 *
 * Why it exists: every server module talks to the database through these, so
 * timeouts, TLS and connection cleanup are set once.
 */
import "server-only";
import { attachDatabasePool } from "@vercel/functions";
import { Pool, type PoolClient } from "pg";
import { withVerifiedTls } from "@/lib/db-url";

/*
 * One pool per process; reused across dev hot reloads. In production DATABASE_URL is Neon's pooled
 * (-pooler) connection. On Vercel, attachDatabasePool keeps a function instance alive just long
 * enough to close idle connections cleanly (Neon + Vercel Fluid compute guidance).
 */
// Stored on globalThis so a dev hot reload reuses the pool instead of opening a new one.
const globalForPool = globalThis as unknown as { aidisPool?: Pool };

/**
 * Returns the shared connection pool, creating it on first use.
 *
 * Input: none; reads DATABASE_URL, DATABASE_POOL_MAX and VERCEL from the environment.
 * Output: the pg Pool. Throws if DATABASE_URL is missing.
 *
 * Why: created lazily so pages that never use the database do not need it configured.
 */
export function db(): Pool {
  if (!globalForPool.aidisPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL is not configured");
    globalForPool.aidisPool = new Pool({
      connectionString: withVerifiedTls(connectionString),
      max: Number(process.env.DATABASE_POOL_MAX ?? 10),
      connectionTimeoutMillis: 5_000,
      // Close idle connections sooner on Vercel, where instances are short-lived.
      idleTimeoutMillis: process.env.VERCEL ? 5_000 : 30_000,
      statement_timeout: 10_000, // honoured on direct connections; Neon's pooler ignores it…
      query_timeout: 10_000, // …so the client also gives up after 10 s
    });
    attachDatabasePool(globalForPool.aidisPool);
  }
  return globalForPool.aidisPool;
}

/**
 * Runs `fn` inside a database transaction.
 *
 * Input: `fn`, an async function given a dedicated client; `pool`, optional
 * (defaults to the shared pool; tests pass their own).
 * Output: whatever `fn` returns, after COMMIT. If `fn` throws, the
 * transaction is rolled back and the error is re-thrown.
 *
 * Why: several writes (e.g. an inquiry plus its activity and outbox rows) must
 * succeed or fail together.
 */
export async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>,
  pool: Pool = db(),
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    // Ignore a failed ROLLBACK (e.g. broken connection) so the original error is the one thrown.
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

/**
 * True for errors that mean the database is unreachable or overloaded (→ 503, retry later).
 *
 * Input: `error`, any caught value.
 * Output: true for network errors, Postgres shutdown/startup (57P01, 57P03),
 * too many connections (53300), or timeout/termination/connection messages.
 *
 * Why: lets callers answer "try again later" instead of a generic server error.
 */
export function isDatabaseUnavailable(error: unknown): boolean {
  const e = error as { code?: string; message?: string };
  return (
    ["ECONNREFUSED", "ECONNRESET", "ETIMEDOUT", "ENOTFOUND", "57P01", "57P03", "53300"].includes(
      e?.code ?? "",
    ) || /timeout|terminat|Connection/i.test(e?.message ?? "")
  );
}
