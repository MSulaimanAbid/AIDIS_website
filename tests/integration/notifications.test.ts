import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { submitInquiry } from "@/lib/server/inquiries";
import { retryNotification } from "@/lib/server/inbox";
import { MailError, type Mailer, type MailMessage } from "@/lib/server/mailer";
import { MAX_ATTEMPTS, processDueNotifications } from "@/lib/server/notifications";
import { resetDatabase, testPool, validPayload } from "./db-helpers";

const pool = testPool();
afterAll(() => pool.end());
const cfg = {
  from: "test@example.invalid",
  to: "studio@example.invalid",
  appOrigin: "http://localhost:3100",
};
let staff: { ownerId: string; memberId: string };

beforeEach(async () => {
  staff = await resetDatabase(pool);
  await submitInquiry(
    { payload: validPayload, requestKey: "notify-key-001", clientAddress: "203.0.113.7" },
    { pool },
  );
});

function recordingMailer(fail?: () => Error): Mailer & { sent: MailMessage[] } {
  const sent: MailMessage[] = [];
  return {
    sent,
    async send(message) {
      if (fail) throw fail();
      sent.push(message);
      return { providerRef: `test-${sent.length}` };
    },
  };
}

const outbox = async () =>
  (await pool.query("SELECT id, state, attempts, next_attempt_at, provider_ref FROM outbox"))
    .rows[0];
const actions = async () =>
  (await pool.query<{ action: string }>("SELECT action FROM activity ORDER BY id")).rows.map(
    (r) => r.action,
  );

describe("notification worker", () => {
  it("sends once with only the reference, service, time and inbox link", async () => {
    const mailer = recordingMailer();
    const summary = await processDueNotifications(pool, mailer, cfg);
    expect(summary).toMatchObject({ claimed: 1, sent: 1 });
    const message = mailer.sent[0];
    expect(message.to).toBe(cfg.to);
    expect(message.text).toMatch(/Reference: AID-/);
    expect(message.text).toContain("Service: Automation");
    expect(message.text).toContain("/admin/inquiries/");
    expect(message.text).not.toContain(validPayload.email);
    expect(message.text).not.toContain(validPayload.name);
    expect(message.text).not.toContain(validPayload.message);
    const row = await outbox();
    expect(message.idempotencyKey).toBe(row.id);
    expect(row).toMatchObject({ state: "sent", attempts: 1, provider_ref: "test-1" });
    expect(await actions()).toEqual(["created", "notification_sent"]);
    // Nothing left to do on the next pass.
    expect((await processDueNotifications(pool, mailer, cfg)).claimed).toBe(0);
  });

  it("retries on the 1/5/30/120-minute schedule, then flags exhaustion", async () => {
    const mailer = recordingMailer(() => new MailError("transient", "provider timeout"));
    let now = new Date();
    const delays: number[] = [];
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      const summary = await processDueNotifications(pool, mailer, cfg, now);
      expect(summary.claimed).toBe(1);
      const row = await outbox();
      if (attempt < MAX_ATTEMPTS) {
        expect(row.state).toBe("pending");
        delays.push(Math.round((row.next_attempt_at.getTime() - now.getTime()) / 60_000));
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

  it("does not hand a leased event to a second worker until the lease expires", async () => {
    const hanging: Mailer = { send: () => new Promise(() => {}) }; // simulates a crashed worker
    void processDueNotifications(pool, hanging, cfg);
    await new Promise((r) => setTimeout(r, 300));
    const other = recordingMailer();
    expect((await processDueNotifications(pool, other, cfg)).claimed).toBe(0);
    const later = new Date(Date.now() + 3 * 60_000);
    expect((await processDueNotifications(pool, other, cfg, later)).sent).toBe(1);
    expect(other.sent).toHaveLength(1);
  });
});
