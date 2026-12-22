/*
 * Notification worker — a separate Node.js process (roadmap §2, §9.3).
 *   npm run worker
 * Polls the outbox, sends notifications, records heartbeat and queue-age alerts. Safe to run more
 * than one copy: events are claimed with row locks and leases.
 */
import { Pool } from "pg";
import { withVerifiedTls } from "@/lib/db-url";
import { serverEnv } from "@/lib/server/env";
import { logError, logInfo } from "@/lib/server/log";
import { createMailer } from "@/lib/server/mailer";
import {
  checkQueueHealth,
  heartbeat,
  processDueNotifications,
  pruneRateLimits,
} from "@/lib/server/notifications";

const POLL_MS = Number(process.env.WORKER_POLL_MS ?? 10_000);
const HEALTH_EVERY = 6; // passes (~1 minute at the default poll interval)

async function main() {
  const env = serverEnv();
  // Long-running process: a small pool on Neon's pooled URL, kept for the life of the worker.
  const pool = new Pool({
    connectionString: withVerifiedTls(env.DATABASE_URL),
    max: 3,
    connectionTimeoutMillis: 10_000,
    query_timeout: 30_000,
  });
  const mailer = createMailer(env.MAIL_PROVIDER);
  const cfg = { from: env.MAIL_FROM, to: env.INQUIRY_NOTIFICATION_TO, appOrigin: env.APP_ORIGIN };

  let stopping = false;
  const stop = () => {
    stopping = true;
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);

  logInfo("worker_started", { pollMs: POLL_MS, provider: env.MAIL_PROVIDER });
  let pass = 0;
  while (!stopping) {
    try {
      await heartbeat(pool);
      const summary = await processDueNotifications(pool, mailer, cfg);
      if (summary.claimed) logInfo("worker_pass", summary);
      if (pass % HEALTH_EVERY === 0) {
        await checkQueueHealth(pool);
        await pruneRateLimits(pool);
      }
    } catch (error) {
      logError("worker_pass_failed", error); // e.g. database briefly unavailable; keep polling
    }
    pass += 1;
    await new Promise((r) => setTimeout(r, POLL_MS));
  }
  await pool.end();
  logInfo("worker_stopped");
}

main().catch((error) => {
  logError("worker_crashed", error);
  process.exit(1);
});
