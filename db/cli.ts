/*
 * Database commands:  tsx db/cli.ts migrate | seed | staff <add|deactivate|list> …
 * Uses DATABASE_URL_UNPOOLED when set (Neon's direct connection: migrations hold a session-level
 * advisory lock, which a transaction-mode pooler cannot keep), else DATABASE_URL.
 * npm scripts load .env.local via --env-file-if-exists.
 */
import { Pool } from "pg";
import { withVerifiedTls } from "../lib/db-url";
import { migrate } from "./migrate";
import { seedDevelopment } from "./seed";
import { staffCommand } from "./staff";

async function main() {
  const command = process.argv[2];
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const pool = new Pool({ connectionString: withVerifiedTls(url), max: 2 });
  try {
    if (command === "migrate") {
      await migrate(pool);
      console.log("migrations up to date");
    } else if (command === "seed") {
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
      console.log(await staffCommand(pool, process.argv.slice(3)));
    } else {
      throw new Error("usage: tsx db/cli.ts migrate|seed|staff");
    }
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error((error as Error).message);
  process.exit(1);
});
