import "server-only";
import { attachDatabasePool } from "@vercel/functions";
import { Pool, type PoolClient } from "pg";
import { withVerifiedTls } from "@/lib/db-url";

/*
 * One pool per process; reused across dev hot reloads. In production DATABASE_URL is Neon's pooled
 * (-pooler) connection. On Vercel, attachDatabasePool keeps a function instance alive just long
 * enough to close idle connections cleanly (Neon + Vercel Fluid compute guidance).
 */
const globalForPool = globalThis as unknown as { aidisPool?: Pool };

export function db(): Pool {
  if (!globalForPool.aidisPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL is not configured");
    globalForPool.aidisPool = new Pool({
      connectionString: withVerifiedTls(connectionString),
      max: Number(process.env.DATABASE_POOL_MAX ?? 10),
      connectionTimeoutMillis: 5_000,
      idleTimeoutMillis: process.env.VERCEL ? 5_000 : 30_000,
      statement_timeout: 10_000, // honoured on direct connections; Neon's pooler ignores it…
      query_timeout: 10_000, // …so the client also gives up after 10 s
    });
    attachDatabasePool(globalForPool.aidisPool);
  }
  return globalForPool.aidisPool;
}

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
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

/** True for errors that mean the database is unreachable or overloaded (→ 503, retry later). */
export function isDatabaseUnavailable(error: unknown): boolean {
  const e = error as { code?: string; message?: string };
  return (
    ["ECONNREFUSED", "ECONNRESET", "ETIMEDOUT", "ENOTFOUND", "57P01", "57P03", "53300"].includes(
      e?.code ?? "",
    ) || /timeout|terminat|Connection/i.test(e?.message ?? "")
  );
}
