import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { submitInquiry } from "@/lib/server/inquiries";
import {
  addNote,
  assignOwner,
  changeStage,
  deleteInquiry,
  getInquiry,
  listInquiries,
  setNextAction,
} from "@/lib/server/inbox";
import { resetDatabase, testPool, validPayload } from "./db-helpers";

const pool = testPool();
afterAll(() => pool.end());
let staff: { ownerId: string; memberId: string };
let inquiryId: string;

beforeEach(async () => {
  staff = await resetDatabase(pool);
  await submitInquiry(
    { payload: validPayload, requestKey: "inbox-key-0001", clientAddress: "203.0.113.5" },
    { pool },
  );
  inquiryId = (await pool.query("SELECT id FROM inquiries")).rows[0].id;
});

const version = async () =>
  (await pool.query("SELECT version FROM inquiries WHERE id = $1", [inquiryId])).rows[0].version;

describe("inbox mutations", () => {
  it("changes stage, bumps the version and records who did it", async () => {
    expect(await changeStage(inquiryId, 1, "contacted", "", staff.memberId, pool)).toBe("ok");
    expect(await version()).toBe(2);
    const detail = await getInquiry(inquiryId, pool);
    expect(detail?.stage).toBe("contacted");
    const event = detail?.activity.find((a) => a.action === "stage_changed");
    expect(event).toMatchObject({ oldStage: "new", newStage: "contacted" });
  });

  it("refuses a stale update instead of overwriting another person's change", async () => {
    expect(await assignOwner(inquiryId, 1, staff.ownerId, staff.ownerId, pool)).toBe("ok");
    expect(await changeStage(inquiryId, 1, "contacted", "", staff.memberId, pool)).toBe("stale");
    expect((await getInquiry(inquiryId, pool))?.stage).toBe("new");
  });

  it("requires a reason to mark spam", async () => {
    expect(await changeStage(inquiryId, 1, "spam", "  ", staff.ownerId, pool)).toBe("invalid");
    expect(await changeStage(inquiryId, 1, "spam", "Bot text", staff.ownerId, pool)).toBe("ok");
  });

  it("filters by owner, stage and overdue follow-ups", async () => {
    await assignOwner(inquiryId, 1, staff.memberId, staff.ownerId, pool);
    await setNextAction(inquiryId, 2, new Date(Date.now() - 60_000), staff.ownerId, pool);
    const mine = await listInquiries({ owner: "me" }, staff.memberId, pool);
    expect(mine.items).toHaveLength(1);
    expect((await listInquiries({ owner: "unassigned" }, staff.memberId, pool)).items).toHaveLength(
      0,
    );
    expect((await listInquiries({ overdue: true }, staff.memberId, pool)).items).toHaveLength(1);
    expect((await listInquiries({ stage: "won" }, staff.memberId, pool)).items).toHaveLength(0);
  });

  it("appends notes to the timeline and rejects empty ones", async () => {
    expect(await addNote(inquiryId, "Called, left a message.", staff.memberId, pool)).toBe("ok");
    expect(await addNote(inquiryId, "   ", staff.memberId, pool)).toBe("invalid");
    const notes = (await getInquiry(inquiryId, pool))?.activity.filter(
      (a) => a.action === "note_added",
    );
    expect(notes?.map((n) => n.note)).toEqual(["Called, left a message."]);
  });

  it("deletes the inquiry with its history and queued notification", async () => {
    expect(await deleteInquiry(inquiryId, 99, staff.ownerId, pool)).toBe("stale");
    expect(await deleteInquiry(inquiryId, 1, staff.ownerId, pool)).toBe("ok");
    const left = await pool.query(
      "SELECT (SELECT count(*)::int FROM activity) a, (SELECT count(*)::int FROM outbox) o",
    );
    expect(left.rows[0]).toEqual({ a: 0, o: 0 });
  });
});
