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

export type InboxFilters = {
  stage?: Stage;
  owner?: "me" | "unassigned" | string;
  source?: string;
  overdue?: boolean;
  cursor?: string;
};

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
  notification: string | null;
  createdAt: Date;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const closedList = `(${closedStages.map((s) => `'${s}'`).join(",")})`;

/** Newest first, 25 per page, keyset cursor on (created_at, id). */
export async function listInquiries(
  filters: InboxFilters,
  viewerId: string,
  pool: Pool = db(),
): Promise<{ items: InboxItem[]; nextCursor: string | null }> {
  const where: string[] = [];
  const params: unknown[] = [];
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
      LIMIT ${PAGE_SIZE + 1}`,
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

export async function listSources(pool: Pool = db()): Promise<string[]> {
  const { rows } = await pool.query<{ source: string }>(
    `SELECT DISTINCT attribution ->> 'source' AS source FROM inquiries
      WHERE attribution ->> 'source' IS NOT NULL ORDER BY 1 LIMIT 50`,
  );
  return rows.map((r) => r.source);
}

export async function listActiveStaff(pool: Pool = db()) {
  const { rows } = await pool.query<{ id: string; display_name: string; role: string }>(
    "SELECT id, display_name, role FROM staff WHERE active ORDER BY display_name",
  );
  return rows;
}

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
      id: String(a.id),
      action: a.action,
      actorName: a.display_name,
      oldStage: a.old_stage,
      newStage: a.new_stage,
      note: a.note,
      createdAt: a.created_at,
    })),
  };
}

export type MutationResult = "ok" | "stale" | "not-found" | "invalid";

/**
 * Locks the row, checks the expected version (optimistic concurrency → "stale"), applies the
 * update, bumps the version and writes the activity event — all in one transaction.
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

/** Notes append to the timeline; they do not edit the inquiry, so no version check is needed. */
export async function addNote(id: string, note: string, actorId: string, pool: Pool = db()) {
  const text = note.trim();
  if (!UUID.test(id)) return "not-found" as const;
  if (!text || text.length > NOTE_MAX) return "invalid" as const;
  const { rowCount } = await pool.query(
    `INSERT INTO activity (inquiry_id, actor_id, action, note)
     SELECT id, $2, 'note_added', $3 FROM inquiries WHERE id = $1`,
    [id, actorId, text],
  );
  return rowCount ? ("ok" as const) : ("not-found" as const);
}

/** Owner only. Re-queues the SAME outbox event (provider deduplication key stays stable). */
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

/** Owner only. Permanently removes the inquiry with its notes, activity and queued tasks. */
export async function deleteInquiry(
  id: string,
  version: number,
  actorId: string,
  pool: Pool = db(),
) {
  if (!UUID.test(id)) return "not-found" as const;
  const { rowCount } = await pool.query("DELETE FROM inquiries WHERE id = $1 AND version = $2", [
    id,
    version,
  ]);
  if (rowCount) {
    logInfo("inquiry_deleted", { inquiryId: id, actorId });
    return "ok" as const;
  }
  const exists = await pool.query("SELECT 1 FROM inquiries WHERE id = $1", [id]);
  return exists.rowCount ? ("stale" as const) : ("not-found" as const);
}
