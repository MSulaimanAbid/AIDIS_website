/**
 * @file Command-line entry point for database tasks.
 *
 * Usage: `tsx db/cli.ts migrate | seed | staff <add|deactivate|list> …`
 *
 * What it does: opens a small connection pool, runs the requested command, then
 * closes the pool and exits with code 1 on any error.
 *
 * Why it exists: one place to run migrations, the development seed and staff
 * management from npm scripts. It uses DATABASE_URL_UNPOOLED when set (Neon's
 * direct connection: migrations hold a session-level advisory lock, which a
 * transaction-mode pooler cannot keep), else DATABASE_URL. The npm scripts load
 * .env.local via --env-file-if-exists.
 */
import { Pool } from "pg";
import { withVerifiedTls } from "../lib/db-url";
import { migrate } from "./migrate";
import { seedDevelopment } from "./seed";
import { staffCommand } from "./staff";

/**
 * Runs the database command named on the command line.
 *
 * Input: none directly; reads `process.argv` (command and its arguments) and the
 * DATABASE_URL_UNPOOLED / DATABASE_URL / APP_ENV environment variables.
 * Output: a promise that resolves when the command is done; throws on bad usage
 * or a refused/failed command.
 *
 * Why: dispatches to migrate, seed or staff and always closes the pool so the
 * process can exit.
 */
async function main() {
  const command = process.argv[2];
  // Prefer the direct (unpooled) connection; see the file docstring for why.
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  // Two connections are plenty for one-off CLI work.
  const pool = new Pool({ connectionString: withVerifiedTls(url), max: 2 });
  try {
    if (command === "migrate") {
      await migrate(pool);
      console.log("migrations up to date");
    } else if (command === "seed") {
      // Safety check: seeding is for development only.
      if (process.env.APP_ENV && process.env.APP_ENV !== "development") {
        throw new Error("Refusing to seed: APP_ENV is not development");
      }
      // Development identities never go into a hosted database (e.g. the Neon production branch).
      const host = new URL(url).hostname;
      if (!["localhost", "127.0.0.1", "::1"].includes(host)) {
        throw new Error(`Refusing to seed: ${host} is not a local database`);
      }
      await seedDevelopment(pool);
      console.log("development seed applied");
    } else if (command === "staff") {
      // Pass the remaining arguments (e.g. "add user_… owner Name") to the staff command.
      console.log(await staffCommand(pool, process.argv.slice(3)));
    } else {
      throw new Error("usage: tsx db/cli.ts migrate|seed|staff");
    }
  } finally {
    // Always close the pool, otherwise open connections keep the process alive.
    await pool.end();
  }
}

// Print only the error message (no stack) and exit non-zero so scripts notice the failure.
main().catch((error) => {
  console.error((error as Error).message);
  process.exit(1);
});
