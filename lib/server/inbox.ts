/**
 * @file Database queries and changes behind the private staff inbox (roadmap §9.4).
 *
 * What it does: lists and filters inquiries with cursor paging, loads one
 * inquiry with its activity, and changes stage, owner, next action, notes,
 * notification retries and deletion.
 *
 * Why it exists: keeps all inbox SQL in one server-only module. Edits use a
 * version number so two staff editing at once cannot silently overwrite each
 * other, and every change is written to the activity timeline.
 */
import "server-only";
import type { Pool } from "pg";
import {
  closedStages,
  CLOSURE_REASON_MAX,
  decodeCursor,
  encodeCursor,
  NOTE_MAX,
  PAGE_SIZE,
  type Stage,
} from "@/lib/inbox-shared";
import { db, withTransaction } from "./db";
import { NOTIFY_EVENT } from "./inquiries";
import { logInfo } from "./log";

/** Inbox list filters, usually read from the page's URL. */
export type InboxFilters = {
  stage?: Stage;
  /** "me", "unassigned" or a staff id. */
  owner?: "me" | "unassigned" | string;
  /** A campaign source, or "direct" for inquiries without one. */
  source?: string;
  overdue?: boolean;
  /** Opaque cursor from the previous page's `nextCursor`. */
  cursor?: string;
};

/** One row of the inbox list. */
export type InboxItem = {
  id: string;
  publicRef: string;
  name: string;
  company: string | null;
  service: string;
  stage: Stage;
  ownerName: string | null;
  nextActionAt: Date | null;
  overdue: boolean;
  source: string | null;
  /** State of the notification email (pending, processing, sent, exhausted), if any. */
  notification: string | null;
  createdAt: Date;
};

// Ids from URLs and forms are checked against this before reaching SQL.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// SQL list of closed stages, e.g. ('won','lost','spam'); built from constants, not user input.
const closedList = `(${closedStages.map((s) => `'${s}'`).join(",")})`;

/**
 * Newest first, 25 per page, keyset cursor on (created_at, id).
 *
 * Input: `filters`; `viewerId`, the signed-in staff id (for owner "me");
 * `pool` (optional, for tests).
 * Output: `items` for this page and `nextCursor` (null on the last page).
 *
 * Why: the inbox list page. A keyset cursor stays correct when new inquiries
 * arrive, unlike page numbers.
 */
export async function listInquiries(
  filters: InboxFilters,
  viewerId: string,
  pool: Pool = db(),
): Promise<{ items: InboxItem[]; nextCursor: string | null }> {
  const where: string[] = [];
  const params: unknown[] = [];
  // Adds a value to the query parameters and returns its placeholder ($1, $2, …), so values are never pasted into SQL.
  const p = (v: unknown) => `$${params.push(v)}`;

  if (filters.stage) where.push(`i.stage = ${p(filters.stage)}`);
  if (filters.owner === "me") where.push(`i.owner_id = ${p(viewerId)}`);
  else if (filters.owner === "unassigned") where.push("i.owner_id IS NULL");
  else if (filters.owner && UUID.test(filters.owner))
    where.push(`i.owner_id = ${p(filters.owner)}`);
  if (filters.source === "direct") where.push("i.attribution ->> 'source' IS NULL");
  else if (filters.source) where.push(`i.attribution ->> 'source' = ${p(filters.source)}`);
  if (filters.overdue) {
    where.push(`i.next_action_at < now() AND i.stage NOT IN ${closedList}`);
  }
  const cursor = decodeCursor(filters.cursor);
  // Rows strictly after the last row of the previous page in (created_at, id) order.
  if (cursor) {
    where.push(
      `(i.created_at, i.id) < (${p(cursor.createdAt)}::timestamptz, ${p(cursor.id)}::uuid)`,
    );
  }

  const { rows } = await pool.query(
    `SELECT i.id, i.public_ref, i.name, i.company, i.service, i.stage, i.next_action_at,
            i.created_at, i.attribution ->> 'source' AS source, s.display_name AS owner_name,
            (i.next_action_at < now() AND i.stage NOT IN ${closedList}) AS overdue,
            o.state AS notification
       FROM inquiries i
       LEFT JOIN staff s ON s.id = i.owner_id
       LEFT JOIN outbox o ON o.inquiry_id = i.id AND o.event_type = '${NOTIFY_EVENT}'
      ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
      ORDER BY i.created_at DESC, i.id DESC
      LIMIT ${PAGE_SIZE + 1}`, // one extra row tells us whether another page exists
    params,
  );

  const page = rows.slice(0, PAGE_SIZE);
  const last = page.at(-1);
  return {
    items: page.map((r) => ({
      id: r.id,
      publicRef: r.public_ref,
      name: r.name,
      company: r.company,
      service: r.service,
      stage: r.stage,
      ownerName: r.owner_name,
      nextActionAt: r.next_action_at,
      overdue: !!r.overdue,
      source: r.source,
      notification: r.notification,
      createdAt: r.created_at,
    })),
    nextCursor:
      rows.length > PAGE_SIZE && last
        ? encodeCursor({ createdAt: new Date(last.created_at).toISOString(), id: last.id })
        : null,
  };
}

/**
 * Lists the campaign sources seen on inquiries.
 *
 * Input: `pool` (optional). Output: up to 50 distinct source names, A–Z.
 * Why: fills the inbox's "source" filter.
 */
export async function listSources(pool: Pool = db()): Promise<string[]> {
  const { rows } = await pool.query<{ source: string }>(
    `SELECT DISTINCT attribution ->> 'source' AS source FROM inquiries
      WHERE attribution ->> 'source' IS NOT NULL ORDER BY 1 LIMIT 50`,
  );
  return rows.map((r) => r.source);
}

/**
 * Lists active staff.
 *
 * Input: `pool` (optional). Output: id, display name and role of each active staff member, by name.
 * Why: fills the owner filter and the "assign to" choice.
 */
export async function listActiveStaff(pool: Pool = db()) {
  const { rows } = await pool.query<{ id: string; display_name: string; role: string }>(
    "SELECT id, display_name, role FROM staff WHERE active ORDER BY display_name",
  );
  return rows;
}

/** Everything the inquiry detail page shows. */
export type InquiryDetail = {
  id: string;
  publicRef: string;
  name: string;
  email: string;
  company: string | null;
  service: string;
  message: string;
  attribution: Record<string, string> | null;
  stage: Stage;
  closureReason: string | null;
  ownerId: string | null;
  nextActionAt: Date | null;
  createdAt: Date;
  version: number;
  notification: {
    state: string;
    attempts: number;
    nextAttemptAt: Date;
    errorCategory: string | null;
  } | null;
  activity: Array<{
    id: string;
    action: string;
    actorName: string | null;
    oldStage: string | null;
    newStage: string | null;
    note: string | null;
    createdAt: Date;
  }>;
};

/**
 * Loads one inquiry with its notification status and activity timeline.
 *
 * Input: `id`, the inquiry id; `pool` (optional).
 * Output: the InquiryDetail (activity newest first), or null if the id is not
 * a UUID or no such inquiry exists.
 *
 * Why: the inquiry detail page; `version` is passed back with edits so stale
 * changes can be detected.
 */
export async function getInquiry(id: string, pool: Pool = db()): Promise<InquiryDetail | null> {
  if (!UUID.test(id)) return null;
  const { rows } = await pool.query(
    `SELECT i.*, o.state AS n_state, o.attempts AS n_attempts, o.next_attempt_at AS n_next,
            o.error_category AS n_error
       FROM inquiries i
       LEFT JOIN outbox o ON o.inquiry_id = i.id AND o.event_type = '${NOTIFY_EVENT}'
      WHERE i.id = $1`,
    [id],
  );
  const r = rows[0];
  if (!r) return null;
  const activity = await pool.query(
    `SELECT a.id, a.action, a.old_stage, a.new_stage, a.note, a.created_at, s.display_name
       FROM activity a LEFT JOIN staff s ON s.id = a.actor_id
      WHERE a.inquiry_id = $1 ORDER BY a.created_at DESC, a.id DESC`,
    [id],
  );
  return {
    id: r.id,
    publicRef: r.public_ref,
    name: r.name,
    email: r.email,
    company: r.company,
    service: r.service,
    message: r.message,
    attribution: r.attribution,
    stage: r.stage,
    closureReason: r.closure_reason,
    ownerId: r.owner_id,
    nextActionAt: r.next_action_at,
    createdAt: r.created_at,
    version: r.version,
    notification: r.n_state
      ? {
          state: r.n_state,
          attempts: r.n_attempts,
          nextAttemptAt: r.n_next,
          errorCategory: r.n_error,
        }
      : null,
    activity: activity.rows.map((a) => ({
      id: String(a.id), // pg returns bigserial (int8) values as strings; String() makes that explicit
      action: a.action,
      actorName: a.display_name,
      oldStage: a.old_stage,
      newStage: a.new_stage,
      note: a.note,
      createdAt: a.created_at,
    })),
  };
}

/**
 * Result of an inbox change: done, someone else changed it first ("stale"),
 * no such inquiry, or the change itself is not allowed.
 */
export type MutationResult = "ok" | "stale" | "not-found" | "invalid";

/**
 * Locks the row, checks the expected version (optimistic concurrency → "stale"), applies the
 * update, bumps the version and writes the activity event — all in one transaction.
 *
 * Input: `id`; `expectedVersion`, the version the staff member saw; `apply`,
 * a function that makes the change and returns the activity event (or
 * "invalid"); `actorId`; `pool`.
 * Output: a MutationResult. On "invalid", "stale" or "not-found" nothing is written.
 *
 * Why: shared by every edit so the locking, versioning and audit trail are
 * never forgotten.
 */
async function versionedUpdate(
  id: string,
  expectedVersion: number,
  apply: (
    client: import("pg").PoolClient,
    current: { stage: Stage },
  ) => Promise<{ action: string; oldStage?: string; newStage?: string; note?: string } | "invalid">,
  actorId: string,
  pool: Pool,
): Promise<MutationResult> {
  if (!UUID.test(id) || !Number.isInteger(expectedVersion)) return "not-found";
  return withTransaction(async (client) => {
    const { rows } = await client.query<{ stage: Stage; version: number }>(
      "SELECT stage, version FROM inquiries WHERE id = $1 FOR UPDATE",
      [id],
    );
    if (!rows[0]) return "not-found";
    if (rows[0].version !== expectedVersion) return "stale";
    const event = await apply(client, rows[0]);
    // Returning (not throwing) still commits, but `apply` makes its checks before writing anything.
    if (event === "invalid") return "invalid";
    await client.query(
      "UPDATE inquiries SET version = version + 1, updated_at = now() WHERE id = $1",
      [id],
    );
    await client.query(
      `INSERT INTO activity (inquiry_id, actor_id, action, old_stage, new_stage, note)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        id,
        actorId,
        event.action,
        event.oldStage ?? null,
        event.newStage ?? null,
        event.note ?? null,
      ],
    );
    return "ok";
  }, pool);
}

/**
 * Moves an inquiry to another stage.
 *
 * Input: `id`; `version`; `stage`, the new stage; `closureReason` (required
 * for spam, kept only for spam or lost, at most 200 characters); `actorId`; `pool`.
 * Output: a promise of a MutationResult ("invalid" if the stage is unchanged
 * or the reason rules are broken).
 *
 * Why: records who moved the inquiry and why it was closed.
 */
export function changeStage(
  id: string,
  version: number,
  stage: Stage,
  closureReason: string,
  actorId: string,
  pool: Pool = db(),
) {
  const reason = closureReason.trim();
  return versionedUpdate(
    id,
    version,
    async (client, current) => {
      if (stage === current.stage) return "invalid";
      if (stage === "spam" && !reason) return "invalid"; // Spam needs a closure reason
      if (reason.length > CLOSURE_REASON_MAX) return "invalid";
      // Other stages clear any earlier closure reason.
      const keepReason = stage === "spam" || stage === "lost" ? reason || null : null;
      await client.query("UPDATE inquiries SET stage = $2, closure_reason = $3 WHERE id = $1", [
        id,
        stage,
        keepReason,
      ]);
      return {
        action: "stage_changed",
        oldStage: current.stage,
        newStage: stage,
        note: keepReason ?? undefined,
      };
    },
    actorId,
    pool,
  );
}

/**
 * Assigns (or un-assigns) the staff member responsible for an inquiry.
 *
 * Input: `id`; `version`; `ownerId`, an active staff id or null to un-assign; `actorId`; `pool`.
 * Output: a promise of a MutationResult ("invalid" if the owner is not active staff).
 *
 * Why: makes it clear who follows up each inquiry.
 */
export function assignOwner(
  id: string,
  version: number,
  ownerId: string | null,
  actorId: string,
  pool: Pool = db(),
) {
  return versionedUpdate(
    id,
    version,
    async (client) => {
      if (ownerId) {
        const ok = await client.query("SELECT 1 FROM staff WHERE id = $1 AND active", [ownerId]);
        if (!ok.rowCount) return "invalid";
      }
      await client.query("UPDATE inquiries SET owner_id = $2 WHERE id = $1", [id, ownerId]);
      return { action: "assigned" };
    },
    actorId,
    pool,
  );
}

/**
 * Sets or clears the next follow-up time.
 *
 * Input: `id`; `version`; `at`, the time (UTC) or null; `actorId`; `pool`.
 * Output: a promise of a MutationResult.
 *
 * Why: inquiries past their next action (and not closed) show as overdue.
 */
export function setNextAction(
  id: string,
  version: number,
  at: Date | null,
  actorId: string,
  pool: Pool = db(),
) {
  return versionedUpdate(
    id,
    version,
    async (client) => {
      await client.query("UPDATE inquiries SET next_action_at = $2 WHERE id = $1", [id, at]);
      return { action: "next_action_set" };
    },
    actorId,
    pool,
  );
}

/**
 * Notes append to the timeline; they do not edit the inquiry, so no version check is needed.
 *
 * Input: `id`; `note`, the text (trimmed, 1–1000 characters); `actorId`; `pool`.
 * Output: "ok", "invalid" (empty or too long) or "not-found".
 *
 * Why: lets staff record calls and decisions next to the inquiry.
 */
export async function addNote(id: string, note: string, actorId: string, pool: Pool = db()) {
  const text = note.trim();
  if (!UUID.test(id)) return "not-found" as const;
  if (!text || text.length > NOTE_MAX) return "invalid" as const;
  // INSERT … SELECT inserts nothing when the inquiry does not exist, so rowCount tells us.
  const { rowCount } = await pool.query(
    `INSERT INTO activity (inquiry_id, actor_id, action, note)
     SELECT id, $2, 'note_added', $3 FROM inquiries WHERE id = $1`,
    [id, actorId, text],
  );
  return rowCount ? ("ok" as const) : ("not-found" as const);
}

/**
 * Owner only. Re-queues the SAME outbox event (provider deduplication key stays stable).
 *
 * Input: `id`, the inquiry id; `actorId`; `pool`.
 * Output: "ok", "invalid" (notification is not exhausted) or "not-found" (bad id).
 *
 * Why: after a mail outage an owner can send the notification again; attempts
 * reset to 0 so the full retry schedule runs again. The role check is the
 * caller's job (requireStaffAction("owner")).
 */
export async function retryNotification(id: string, actorId: string, pool: Pool = db()) {
  if (!UUID.test(id)) return "not-found" as const;
  return withTransaction(async (client) => {
    const { rowCount } = await client.query(
      `UPDATE outbox SET state = 'pending', attempts = 0, next_attempt_at = now(),
              lease_expires_at = NULL, error_category = NULL, updated_at = now()
        WHERE inquiry_id = $1 AND event_type = $2 AND state = 'exhausted'`,
      [id, NOTIFY_EVENT],
    );
    if (!rowCount) return "invalid" as const;
    await client.query(
      "INSERT INTO activity (inquiry_id, actor_id, action) VALUES ($1, $2, 'notification_retried')",
      [id, actorId],
    );
    return "ok" as const;
  }, pool);
}

/**
 * Owner only. Permanently removes the inquiry with its notes, activity and queued tasks.
 *
 * Input: `id`; `version`, the version the owner saw; `actorId`; `pool`.
 * Output: "ok", "stale" (changed since it was loaded) or "not-found".
 *
 * Why: lets owners erase an inquiry completely. Related activity and
 * outbox rows go with it through ON DELETE CASCADE; the deletion itself is
 * logged with ids only.
 */
export async function deleteInquiry(
  id: string,
  version: number,
  actorId: string,
  pool: Pool = db(),
) {
  if (!UUID.test(id)) return "not-found" as const;
  // Delete only if the version still matches, so a just-edited inquiry is not removed by surprise.
  const { rowCount } = await pool.query("DELETE FROM inquiries WHERE id = $1 AND version = $2", [
    id,
    version,
  ]);
  if (rowCount) {
    logInfo("inquiry_deleted", { inquiryId: id, actorId });
    return "ok" as const;
  }
  // Nothing deleted: tell "changed meanwhile" apart from "already gone".
  const exists = await pool.query("SELECT 1 FROM inquiries WHERE id = $1", [id]);
  return exists.rowCount ? ("stale" as const) : ("not-found" as const);
}
