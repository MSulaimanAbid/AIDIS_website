/**
 * @file Integration tests for the staff inbox actions (lib/server/inbox).
 *
 * What it does: stores one real inquiry, then checks stage changes, owner
 * assignment, filters, notes and deletion against a real Postgres database.
 *
 * Why it exists: these actions rely on database behaviour (version numbers for
 * stale-update protection, activity history, cascading deletes) that only a
 * real database can prove.
 */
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
// Close the pool after the file so Vitest can exit.
afterAll(() => pool.end());
let staff: { ownerId: string; memberId: string };
let inquiryId: string;

// Before each test: clean database plus exactly one stored inquiry to work on.
beforeEach(async () => {
  staff = await resetDatabase(pool);
  await submitInquiry(
    { payload: validPayload, requestKey: "inbox-key-0001", clientAddress: "203.0.113.5" },
    { pool },
  );
  inquiryId = (await pool.query("SELECT id FROM inquiries")).rows[0].id;
});

/**
 * Reads the inquiry's current version number.
 *
 * Input: none (uses the `inquiryId` stored in beforeEach).
 * Output: a promise of the version number.
 *
 * Why: lets tests check that each change bumps the version used for
 * stale-update detection.
 */
const version = async () =>
  (await pool.query("SELECT version FROM inquiries WHERE id = $1", [inquiryId])).rows[0].version;

// Each action takes the version the caller last saw; a fresh inquiry is version 1.
describe("inbox mutations", () => {
  // Proves a stage change saves, bumps the version and writes an activity event.
  it("changes stage, bumps the version and records who did it", async () => {
    expect(await changeStage(inquiryId, 1, "contacted", "", staff.memberId, pool)).toBe("ok");
    expect(await version()).toBe(2);
    const detail = await getInquiry(inquiryId, pool);
    expect(detail?.stage).toBe("contacted");
    const event = detail?.activity.find((a) => a.action === "stage_changed");
    expect(event).toMatchObject({ oldStage: "new", newStage: "contacted" });
  });

  // Proves optimistic locking: an update based on an old version is refused.
  it("refuses a stale update instead of overwriting another person's change", async () => {
    // The first change moves the version to 2, so the second (still sending 1) is stale.
    expect(await assignOwner(inquiryId, 1, staff.ownerId, staff.ownerId, pool)).toBe("ok");
    expect(await changeStage(inquiryId, 1, "contacted", "", staff.memberId, pool)).toBe("stale");
    expect((await getInquiry(inquiryId, pool))?.stage).toBe("new");
  });

  // Proves marking spam needs a non-blank reason.
  it("requires a reason to mark spam", async () => {
    expect(await changeStage(inquiryId, 1, "spam", "  ", staff.ownerId, pool)).toBe("invalid");
    expect(await changeStage(inquiryId, 1, "spam", "Bot text", staff.ownerId, pool)).toBe("ok");
  });

  // Proves the list filters (owner, stage, overdue next action) return the right rows.
  it("filters by owner, stage and overdue follow-ups", async () => {
    await assignOwner(inquiryId, 1, staff.memberId, staff.ownerId, pool);
    // Version is now 2; set a next action one minute in the past so it is overdue.
    await setNextAction(inquiryId, 2, new Date(Date.now() - 60_000), staff.ownerId, pool);
    const mine = await listInquiries({ owner: "me" }, staff.memberId, pool);
    expect(mine.items).toHaveLength(1);
    expect((await listInquiries({ owner: "unassigned" }, staff.memberId, pool)).items).toHaveLength(
      0,
    );
    expect((await listInquiries({ overdue: true }, staff.memberId, pool)).items).toHaveLength(1);
    expect((await listInquiries({ stage: "won" }, staff.memberId, pool)).items).toHaveLength(0);
  });

  // Proves notes are added to the timeline and blank notes are rejected.
  it("appends notes to the timeline and rejects empty ones", async () => {
    expect(await addNote(inquiryId, "Called, left a message.", staff.memberId, pool)).toBe("ok");
    expect(await addNote(inquiryId, "   ", staff.memberId, pool)).toBe("invalid");
    const notes = (await getInquiry(inquiryId, pool))?.activity.filter(
      (a) => a.action === "note_added",
    );
    expect(notes?.map((n) => n.note)).toEqual(["Called, left a message."]);
  });

  // Proves delete checks the version and removes the activity and outbox rows too.
  it("deletes the inquiry with its history and queued notification", async () => {
    // Wrong version (99) must be refused before the real delete succeeds.
    expect(await deleteInquiry(inquiryId, 99, staff.ownerId, pool)).toBe("stale");
    expect(await deleteInquiry(inquiryId, 1, staff.ownerId, pool)).toBe("ok");
    const left = await pool.query(
      "SELECT (SELECT count(*)::int FROM activity) a, (SELECT count(*)::int FROM outbox) o",
    );
    expect(left.rows[0]).toEqual({ a: 0, o: 0 });
  });
});
