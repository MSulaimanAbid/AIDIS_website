/**
 * @file Notification worker — a separate Node.js process (roadmap §2, §9.3).
 *
 * Usage: `npm run worker`
 *
 * What it does: polls the outbox, sends notifications, records heartbeat and
 * queue-age alerts, and prunes old rate-limit rows.
 *
 * Why it exists: sending email outside the web request keeps form submissions
 * fast and lets failed sends be retried. Safe to run more than one copy:
 * events are claimed with row locks and leases.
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

// Pause between passes (default 10 s).
const POLL_MS = Number(process.env.WORKER_POLL_MS ?? 10_000);
const HEALTH_EVERY = 6; // passes (~1 minute at the default poll interval)

/**
 * Runs the worker loop until the process is asked to stop.
 *
 * Input: none; reads the validated server environment.
 * Output: a promise that resolves after SIGINT/SIGTERM, once the current pass
 * finishes and the pool is closed.
 *
 * Why: each pass records a heartbeat and sends due notifications; every
 * HEALTH_EVERY passes it also checks queue health and prunes rate limits.
 */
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

  // Graceful shutdown: a signal only sets a flag, so the loop ends after the current pass.
  let stopping = false;
  // Input: none. Output: nothing. Why: signal handler that asks the loop to stop after this pass.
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
    // Wait before the next pass.
    await new Promise((r) => setTimeout(r, POLL_MS));
  }
  await pool.end();
  logInfo("worker_stopped");
}

// A crash (e.g. invalid environment) is logged and exits non-zero so the host can restart it.
main().catch((error) => {
  logError("worker_crashed", error);
  process.exit(1);
});
