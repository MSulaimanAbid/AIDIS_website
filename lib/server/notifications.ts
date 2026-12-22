import "server-only";
import type { Pool } from "pg";
import { services } from "@/content/services";
import { formatStaffTime } from "@/lib/inbox-shared";
import { logError } from "./log";
import { MailError, type Mailer } from "./mailer";

/** Retry schedule after a failed attempt (roadmap §9.3): 1, 5, 30 and 120 minutes. */
export const RETRY_DELAYS_MINUTES = [1, 5, 30, 120] as const;
/** First try + one per scheduled retry. */
export const MAX_ATTEMPTS = RETRY_DELAYS_MINUTES.length + 1;
export const LEASE_SECONDS = 120;
export const QUEUE_AGE_ALERT_MINUTES = 15;

export type NotificationConfig = { from: string; to: string; appOrigin: string };

type Claimed = { id: string; inquiry_id: string; attempts: number };

/**
 * Claims due events with a short lease. FOR UPDATE SKIP LOCKED + the lease mean two workers never
 * hold the same event; a crashed worker's lease simply expires and the event is reclaimed.
 */
export async function claimDue(pool: Pool, limit = 10, now = new Date()): Promise<Claimed[]> {
  const { rows } = await pool.query<Claimed>(
    `UPDATE outbox o
        SET state = 'processing', attempts = o.attempts + 1,
            lease_expires_at = $2::timestamptz + make_interval(secs => $3), updated_at = now()
      WHERE o.id IN (
        SELECT id FROM outbox
         WHERE (state = 'pending' AND next_attempt_at <= $2)
            OR (state = 'processing' AND lease_expires_at < $2)
         ORDER BY next_attempt_at
         LIMIT $1
         FOR UPDATE SKIP LOCKED)
      RETURNING o.id, o.inquiry_id, o.attempts`,
    [limit, now, LEASE_SECONDS],
  );
  return rows;
}

function compose(
  inquiry: { public_ref: string; service: string; created_at: Date },
  inquiryId: string,
  cfg: NotificationConfig,
) {
  const service =
    services.find((s) => s.slug === inquiry.service)?.title ??
    (inquiry.service === "unsure" ? "Not sure yet" : inquiry.service);
  return {
    subject: `New project inquiry ${inquiry.public_ref}`,
    // Deliberately no name, email or message: those stay in the private inbox.
    text: [
      "A new project inquiry was received on the AIDIS website.",
      "",
      `Reference: ${inquiry.public_ref}`,
      `Service: ${service}`,
      `Received: ${formatStaffTime(inquiry.created_at)}`,
      "",
      "Open it in the private inbox:",
      `${cfg.appOrigin.replace(/\/$/, "")}/admin/inquiries/${inquiryId}`,
    ].join("\n"),
  };
}

export type ProcessSummary = { claimed: number; sent: number; retried: number; exhausted: number };

/** One worker pass: claim, send, and record success, retry or exhaustion for each event. */
export async function processDueNotifications(
  pool: Pool,
  mailer: Mailer,
  cfg: NotificationConfig,
  now = new Date(),
): Promise<ProcessSummary> {
  const summary: ProcessSummary = { claimed: 0, sent: 0, retried: 0, exhausted: 0 };
  const claimed = await claimDue(pool, 10, now);
  summary.claimed = claimed.length;

  for (const event of claimed) {
    const { rows } = await pool.query<{ public_ref: string; service: string; created_at: Date }>(
      "SELECT public_ref, service, created_at FROM inquiries WHERE id = $1",
      [event.inquiry_id],
    );
    if (!rows[0]) continue; // inquiry deleted meanwhile; cascade removed the event

    // Fencing: only the holder of this attempt may record the outcome.
    const fence = "id = $1 AND state = 'processing' AND attempts = $2";
    try {
      const message = compose(rows[0], event.inquiry_id, cfg);
      const { providerRef } = await mailer.send({
        ...message,
        to: cfg.to,
        from: cfg.from,
        idempotencyKey: event.id,
      });
      // One statement: outcome and its audit event commit together.
      const res = await pool.query(
        `WITH u AS (
           UPDATE outbox SET state = 'sent', provider_ref = $3, lease_expires_at = NULL,
                  error_category = NULL, updated_at = now() WHERE ${fence} RETURNING inquiry_id)
         INSERT INTO activity (inquiry_id, action) SELECT inquiry_id, 'notification_sent' FROM u`,
        [event.id, event.attempts, providerRef],
      );
      if (res.rowCount) {
        summary.sent += 1;
      }
    } catch (error) {
      const category = error instanceof MailError ? error.category : "transient";
      if (event.attempts >= MAX_ATTEMPTS) {
        const res = await pool.query(
          `WITH u AS (
             UPDATE outbox SET state = 'exhausted', error_category = $3, lease_expires_at = NULL,
                    updated_at = now() WHERE ${fence} RETURNING inquiry_id)
           INSERT INTO activity (inquiry_id, action)
           SELECT inquiry_id, 'notification_exhausted' FROM u`,
          [event.id, event.attempts, category],
        );
        if (res.rowCount) {
          // Operator alert (separate from the inbox flag). Wire to monitoring when chosen.
          logError("ALERT_notification_exhausted", error, { outboxId: event.id, category });
          summary.exhausted += 1;
        }
      } else {
        const delayMinutes = RETRY_DELAYS_MINUTES[event.attempts - 1];
        await pool.query(
          `UPDATE outbox SET state = 'pending', error_category = $3, lease_expires_at = NULL,
                  next_attempt_at = $4::timestamptz + make_interval(mins => $5), updated_at = now()
            WHERE ${fence}`,
          [event.id, event.attempts, category, now, delayMinutes],
        );
        logError("notification_send_failed", error, {
          outboxId: event.id,
          attempt: event.attempts,
        });
        summary.retried += 1;
      }
    }
  }
  return summary;
}

export async function heartbeat(pool: Pool, worker = "notifications") {
  await pool.query(
    `INSERT INTO worker_heartbeats (worker, beat_at) VALUES ($1, now())
     ON CONFLICT (worker) DO UPDATE SET beat_at = now()`,
    [worker],
  );
}

/** Alerts when work has waited too long (roadmap §9.3: pending older than 15 minutes). */
export async function checkQueueHealth(pool: Pool) {
  const { rows } = await pool.query<{ oldest_minutes: number | null; pending: number }>(
    `SELECT (EXTRACT(EPOCH FROM now() - min(created_at)) / 60)::float8 AS oldest_minutes, count(*)::int AS pending
       FROM outbox WHERE state IN ('pending', 'processing')`,
  );
  const { oldest_minutes, pending } = rows[0];
  if (oldest_minutes !== null && oldest_minutes > QUEUE_AGE_ALERT_MINUTES) {
    logError("ALERT_notification_queue_age", new Error("queue age"), {
      pending,
      oldestMinutes: Math.round(oldest_minutes),
    });
  }
  return { pending, oldestMinutes: oldest_minutes };
}

export async function pruneRateLimits(pool: Pool) {
  await pool.query("DELETE FROM rate_limits WHERE window_start < now() - interval '1 day'");
}
