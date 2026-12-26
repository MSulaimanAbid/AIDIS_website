/**
 * @file Inbox vocabulary shared by server code and admin UI (roadmap §9.4).
 *
 * What it does: defines the inquiry stages and their labels, size limits,
 * staff time-zone helpers and the pagination cursor format.
 *
 * Why it exists: the server and the admin pages must agree on the same values;
 * keeping them in one file (with no server-only imports) avoids drift.
 */

/** Every stage an inquiry can be in, in pipeline order. */
export const stages = ["new", "contacted", "qualified", "proposal", "won", "lost", "spam"] as const;
export type Stage = (typeof stages)[number];

/** Human-readable name for each stage. */
export const stageLabel: Record<Stage, string> = {
  new: "New",
  contacted: "Contacted",
  qualified: "Qualified",
  proposal: "Proposal",
  won: "Won",
  lost: "Lost",
  spam: "Spam",
};

/** Stages that end the workflow. */
export const closedStages: readonly Stage[] = ["won", "lost", "spam"];

/**
 * Type guard for stage strings.
 *
 * Input: `v`, any string (e.g. from a form or URL). Output: true if it is a known Stage.
 * Why: lets untrusted input be narrowed safely to the Stage type.
 */
export const isStage = (v: string): v is Stage => (stages as readonly string[]).includes(v);

// Limits that match the database CHECK constraints in db/migrations/001_init.sql.
export const NOTE_MAX = 1000;
export const CLOSURE_REASON_MAX = 200;
// Inquiries per inbox page.
export const PAGE_SIZE = 25;

/** Staff are in Pakistan (UTC+5, no daylight saving); all times are stored in UTC. */
export const STAFF_TIME_ZONE = "Asia/Karachi";
const STAFF_UTC_OFFSET = "+05:00";

const displayFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: STAFF_TIME_ZONE,
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

/**
 * Formats a time for staff.
 *
 * Input: `d`, a Date or ISO string (UTC).
 * Output: e.g. "5 Jan 2027, 14:30 PKT" in Pakistan time.
 * Why: staff read every time in their own zone, labelled so it is unambiguous.
 */
export const formatStaffTime = (d: Date | string) => `${displayFormat.format(new Date(d))} PKT`;

/**
 * `datetime-local` value (staff local time) → UTC Date, or null if empty/invalid.
 *
 * Input: `value`, e.g. "2027-01-05T14:30".
 * Output: the matching instant as a Date, or null.
 *
 * Why: the browser input has no time zone, so it is read as Pakistan time.
 */
export function parseStaffLocalTime(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const d = new Date(`${value}:00${STAFF_UTC_OFFSET}`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * UTC Date → `datetime-local` value in staff local time.
 *
 * Input: `d`, a Date or ISO string.
 * Output: "YYYY-MM-DDTHH:mm" in Pakistan time, for pre-filling the input.
 *
 * Why: the reverse of parseStaffLocalTime; adding 5 hours works because
 * Pakistan has no daylight saving.
 */
export function toStaffLocalInput(d: Date | string): string {
  const shifted = new Date(new Date(d).getTime() + 5 * 60 * 60 * 1000);
  return shifted.toISOString().slice(0, 16);
}

/** Position in the newest-first inbox list: the last row's time and id. */
export type Cursor = { createdAt: string; id: string };

/**
 * Turns a cursor into an opaque URL-safe string.
 *
 * Input: `c`, the cursor. Output: base64url of "createdAt|id".
 * Why: safe to put in a "next page" link.
 */
export function encodeCursor(c: Cursor): string {
  return Buffer.from(`${c.createdAt}|${c.id}`).toString("base64url");
}

/**
 * Reads a cursor from a URL value.
 *
 * Input: `raw`, the string from the URL (or undefined).
 * Output: the cursor, or null if missing or malformed.
 *
 * Why: the value comes from the URL, so it is checked (valid date, UUID-shaped
 * id) before it is used in a query.
 */
export function decodeCursor(raw: string | undefined): Cursor | null {
  if (!raw) return null;
  try {
    const [createdAt, id] = Buffer.from(raw, "base64url").toString("utf8").split("|");
    if (!createdAt || !id || Number.isNaN(Date.parse(createdAt))) return null;
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
    return { createdAt, id };
  } catch {
    return null;
  }
}
