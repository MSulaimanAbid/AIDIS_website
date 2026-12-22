/** Inbox vocabulary shared by server code and admin UI (roadmap §9.4). */

export const stages = ["new", "contacted", "qualified", "proposal", "won", "lost", "spam"] as const;
export type Stage = (typeof stages)[number];

export const stageLabel: Record<Stage, string> = {
  new: "New",
  contacted: "Contacted",
  qualified: "Qualified",
  proposal: "Proposal",
  won: "Won",
  lost: "Lost",
  spam: "Spam",
};

export const closedStages: readonly Stage[] = ["won", "lost", "spam"];
export const isStage = (v: string): v is Stage => (stages as readonly string[]).includes(v);

export const NOTE_MAX = 1000;
export const CLOSURE_REASON_MAX = 200;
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

export const formatStaffTime = (d: Date | string) => `${displayFormat.format(new Date(d))} PKT`;

/** `datetime-local` value (staff local time) → UTC Date, or null if empty/invalid. */
export function parseStaffLocalTime(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const d = new Date(`${value}:00${STAFF_UTC_OFFSET}`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** UTC Date → `datetime-local` value in staff local time. */
export function toStaffLocalInput(d: Date | string): string {
  const shifted = new Date(new Date(d).getTime() + 5 * 60 * 60 * 1000);
  return shifted.toISOString().slice(0, 16);
}

export type Cursor = { createdAt: string; id: string };

export function encodeCursor(c: Cursor): string {
  return Buffer.from(`${c.createdAt}|${c.id}`).toString("base64url");
}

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
