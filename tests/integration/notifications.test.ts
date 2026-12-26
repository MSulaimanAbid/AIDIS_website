/**
 * @file Integration tests for the notification worker (processDueNotifications).
 *
 * What it does: stores one inquiry (which queues one outbox event), then runs
 * the worker with fake mailers to check sending, retries, exhaustion, the
 * owner's manual retry and lease handling.
 *
 * Why it exists: the worker claims events from the outbox table with leases
 * and retry times kept in Postgres, so the behaviour must be proven against a
 * real database. Fake mailers keep real email out of the tests.
 */
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { submitInquiry } from "@/lib/server/inquiries";
import { retryNotification } from "@/lib/server/inbox";
import { MailError, type Mailer, type MailMessage } from "@/lib/server/mailer";
import { MAX_ATTEMPTS, processDueNotifications } from "@/lib/server/notifications";
import { resetDatabase, testPool, validPayload } from "./db-helpers";

const pool = testPool();
// Close the pool after the file so Vitest can exit.
afterAll(() => pool.end());
// Worker settings; .invalid addresses can never receive real mail.
const cfg = {
  from: "test@example.invalid",
  to: "studio@example.invalid",
  appOrigin: "http://localhost:3100",
};
let staff: { ownerId: string; memberId: string };

// Before each test: clean database plus one inquiry, which queues one pending notification.
beforeEach(async () => {
  staff = await resetDatabase(pool);
  await submitInquiry(
    { payload: validPayload, requestKey: "notify-key-001", clientAddress: "203.0.113.7" },
    { pool },
  );
});

/**
 * Builds a fake mailer that records what it is asked to send.
 *
 * Input: `fail`, an optional function returning the error to throw on every send.
 * Output: a Mailer with a `sent` array holding each successfully sent message.
 *
 * Why: lets tests inspect the email content and simulate provider failures
 * without sending real email.
 */
function recordingMailer(fail?: () => Error): Mailer & { sent: MailMessage[] } {
  const sent: MailMessage[] = [];
  return {
    sent,
    /**
     * Records the message, or throws when a failure was requested.
     *
     * Input: `message`, the email to send.
     * Output: a fake provider reference such as "test-1".
     *
     * Why: imitates a real provider reply so the worker can store a reference.
     */
    async send(message) {
      if (fail) throw fail();
      sent.push(message);
      return { providerRef: `test-${sent.length}` };
    },
  };
}

/**
 * Reads the single outbox row.
 *
 * Input: none.
 * Output: the row's id, state, attempts, next_attempt_at and provider_ref.
 *
 * Why: tests check the worker's effect on the queued event.
 */
const outbox = async () =>
  (await pool.query("SELECT id, state, attempts, next_attempt_at, provider_ref FROM outbox"))
    .rows[0];
/**
 * Lists the activity actions in the order they were written.
 *
 * Input: none.
 * Output: an array of action names, e.g. ["created", "notification_sent"].
 *
 * Why: proves the worker records its result in the inquiry's history.
 */
const actions = async () =>
  (await pool.query<{ action: string }>("SELECT action FROM activity ORDER BY id")).rows.map(
    (r) => r.action,
  );

// Covers sending, retry timing and leases for the queued inquiry email.
describe("notification worker", () => {
  // Proves one send happens, and the email holds no personal data from the visitor.
  it("sends once with only the reference, service, time and inbox link", async () => {
    const mailer = recordingMailer();
    const summary = await processDueNotifications(pool, mailer, cfg);
    expect(summary).toMatchObject({ claimed: 1, sent: 1 });
    const message = mailer.sent[0];
    expect(message.to).toBe(cfg.to);
    expect(message.text).toMatch(/Reference: AID-/);
    expect(message.text).toContain("Service: Automation");
    expect(message.text).toContain("/admin/inquiries/");
    // Privacy: the visitor's email, name and message must stay out of the email.
    expect(message.text).not.toContain(validPayload.email);
    expect(message.text).not.toContain(validPayload.name);
    expect(message.text).not.toContain(validPayload.message);
    const row = await outbox();
    // The outbox id doubles as the provider idempotency key, so a resend is not duplicated.
    expect(message.idempotencyKey).toBe(row.id);
    expect(row).toMatchObject({ state: "sent", attempts: 1, provider_ref: "test-1" });
    expect(await actions()).toEqual(["created", "notification_sent"]);
    // Nothing left to do on the next pass.
    expect((await processDueNotifications(pool, mailer, cfg)).claimed).toBe(0);
  });

  // Proves the retry delays and the final "exhausted" state, then that an owner retry works.
  it("retries on the 1/5/30/120-minute schedule, then flags exhaustion", async () => {
    const mailer = recordingMailer(() => new MailError("transient", "provider timeout"));
    // A fake clock: each pass runs just after the previous retry time.
    let now = new Date();
    const delays: number[] = [];
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      const summary = await processDueNotifications(pool, mailer, cfg, now);
      expect(summary.claimed).toBe(1);
      const row = await outbox();
      if (attempt < MAX_ATTEMPTS) {
        expect(row.state).toBe("pending");
        // Record the gap to the next attempt in whole minutes.
        delays.push(Math.round((row.next_attempt_at.getTime() - now.getTime()) / 60_000));
        // Jump one second past the next attempt time so the event is due again.
        now = new Date(row.next_attempt_at.getTime() + 1000);
      } else {
        expect(row.state).toBe("exhausted");
      }
    }
    expect(delays).toEqual([1, 5, 30, 120]);
    expect(await actions()).toEqual(["created", "notification_exhausted"]);

    // Owner retry re-queues the same event (same idempotency key).
    const before = (await outbox()).id;
    expect(
      await retryNotification(
        (await pool.query("SELECT id FROM inquiries")).rows[0].id,
        staff.ownerId,
        pool,
      ),
    ).toBe("ok");
    const ok = recordingMailer();
    await processDueNotifications(pool, ok, cfg);
    expect(ok.sent[0].idempotencyKey).toBe(before);
    expect((await outbox()).state).toBe("sent");
  });

  // Proves a claimed event is locked to its worker until the lease runs out.
  it("does not hand a leased event to a second worker until the lease expires", async () => {
    const hanging: Mailer = { send: () => new Promise(() => {}) }; // simulates a crashed worker
    // Start the hanging worker without awaiting it; it claims the event and never finishes.
    void processDueNotifications(pool, hanging, cfg);
    // Give it time to claim the event.
    await new Promise((r) => setTimeout(r, 300));
    const other = recordingMailer();
    expect((await processDueNotifications(pool, other, cfg)).claimed).toBe(0);
    // Three minutes later the lease has expired, so another worker can take over.
    const later = new Date(Date.now() + 3 * 60_000);
    expect((await processDueNotifications(pool, other, cfg, later)).sent).toBe(1);
    expect(other.sent).toHaveLength(1);
  });
});
