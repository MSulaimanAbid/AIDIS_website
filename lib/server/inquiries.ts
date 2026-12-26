/**
 * @file Stores a new project inquiry (roadmap §9.3).
 *
 * What it does: validates the inquiry, handles retries with the same
 * Idempotency-Key, applies the rate limit, and writes the inquiry, its first
 * activity entry and a notification outbox event in one transaction.
 *
 * Why it exists: both the JSON API and the no-JavaScript server action call
 * `submitInquiry`, so storage rules are identical on both paths.
 */
import "server-only";
import type { Pool, PoolClient } from "pg";
import { validateInquiry, type Inquiry, type InquiryField } from "@/lib/inquiry-schema";
import { db, withTransaction } from "./db";
import { newPublicRef, payloadDigest } from "./digest";
import { hitRateLimit } from "./rate-limit";

/** Outbox event type that tells the worker to email the studio about a new inquiry. */
export const NOTIFY_EVENT = "inquiry.notify";

/** Every way a submission can end; the API and form map each to a response. */
export type SubmitResult =
  | { kind: "created"; reference: string }
  | { kind: "duplicate"; reference: string }
  | { kind: "conflict" }
  | { kind: "invalid"; fieldErrors: Partial<Record<InquiryField, string>> }
  | { kind: "rate-limited"; retryAfterSeconds: number }
  | { kind: "spam"; reference: string };

/** The stored fields needed to answer a repeated request. */
type Existing = { public_ref: string; payload_digest: string };

/**
 * Looks up an inquiry already stored under an Idempotency-Key.
 *
 * Input: `q`, a pool or a transaction client; `requestKey`, the key.
 * Output: its public reference and payload digest, or undefined if none.
 *
 * Why: a retry must find the original instead of storing a second copy.
 */
async function findByRequestKey(q: Pool | PoolClient, requestKey: string) {
  const { rows } = await q.query<Existing>(
    "SELECT public_ref, payload_digest FROM inquiries WHERE request_key = $1",
    [requestKey],
  );
  return rows[0];
}

/**
 * Decides how to answer a request whose key was already used.
 *
 * Input: `existing`, the stored row; `digest`, the new request's payload digest.
 * Output: "duplicate" with the original reference if the body is the same,
 * otherwise "conflict".
 *
 * Why: the same key with a different body is a client mistake, not a retry.
 */
function compare(existing: Existing, digest: string): SubmitResult {
  return existing.payload_digest === digest
    ? { kind: "duplicate", reference: existing.public_ref }
    : { kind: "conflict" };
}

/**
 * Validates and stores one inquiry (roadmap §9.3):
 * 1. normalise + validate, compute a stable payload digest;
 * 2. an existing request key returns the original reference (same digest) or a conflict — retries
 *    never consume rate-limit budget;
 * 3. one transaction inserts the inquiry (stage New), its audit event and a pending outbox event;
 *    if any write fails, none persist.
 *
 * Input: `input` — `payload` (raw form/JSON data), `requestKey` (the
 * Idempotency-Key), `clientAddress` (for the rate limit), `honeypot` (hidden
 * spam field); `options` — an optional `pool` (tests) and rate-limit overrides.
 * Output: a SubmitResult (created, duplicate, conflict, invalid, rate-limited or spam).
 *
 * Why: it is the single, safe way to save an inquiry.
 */
export async function submitInquiry(
  input: { payload: unknown; requestKey: string; clientAddress: string; honeypot?: string },
  options: { pool?: Pool; rateLimit?: { max?: number; windowSeconds?: number } } = {},
): Promise<SubmitResult> {
  const pool = options.pool ?? db();

  // Hidden spam trap: report success to the bot, store nothing.
  if (input.honeypot && input.honeypot.trim() !== "") {
    return { kind: "spam", reference: newPublicRef() };
  }

  const validation = validateInquiry(input.payload);
  if (!validation.ok) return { kind: "invalid", fieldErrors: validation.fieldErrors };
  const data: Inquiry = validation.data;
  // Digest of the cleaned data, so whitespace-only differences still count as identical.
  const digest = payloadDigest(data);

  // Retries are answered before the rate limit, so they never use up the budget.
  const existing = await findByRequestKey(pool, input.requestKey);
  if (existing) return compare(existing, digest);

  const limit = await hitRateLimit(pool, `inquiry:${input.clientAddress}`, options.rateLimit);
  if (!limit.allowed) return { kind: "rate-limited", retryAfterSeconds: limit.retryAfterSeconds };

  return withTransaction(async (client) => {
    // ON CONFLICT DO NOTHING: if another request with the same key won the race, insert nothing.
    const inserted = await client.query<{ id: string; public_ref: string }>(
      `INSERT INTO inquiries
         (public_ref, request_key, payload_digest, name, email, company, service, message, attribution)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (request_key) DO NOTHING
       RETURNING id, public_ref`,
      [
        newPublicRef(),
        input.requestKey,
        digest,
        data.name,
        data.email,
        data.company ?? null,
        data.service,
        data.message,
        data.attribution ? JSON.stringify(data.attribution) : null,
      ],
    );
    if (inserted.rowCount === 0) {
      // A concurrent request with the same key committed first.
      const raced = await findByRequestKey(client, input.requestKey);
      return raced ? compare(raced, digest) : { kind: "conflict" };
    }
    const { id, public_ref } = inserted.rows[0];
    // Audit trail entry, then the outbox event the worker turns into an email.
    await client.query(
      "INSERT INTO activity (inquiry_id, action, new_stage) VALUES ($1, 'created', 'new')",
      [id],
    );
    await client.query("INSERT INTO outbox (inquiry_id, event_type) VALUES ($1, $2)", [
      id,
      NOTIFY_EVENT,
    ]);
    return { kind: "created", reference: public_ref };
  }, pool);
}
