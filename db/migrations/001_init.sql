-- @file First database migration: creates the whole inquiry workflow schema.
--
-- What it does: creates the staff, inquiries, activity, outbox, rate_limits and
-- worker_heartbeats tables plus their indexes.
--
-- Why it exists: db/migrate.ts runs this once per database (recorded in
-- schema_migrations). Migrations are forward-only, so later schema changes go
-- in new numbered files instead of editing this one.
--
-- AIDIS inquiry workflow schema (roadmap §9.1). All timestamps are UTC (timestamptz).

-- pgcrypto provides gen_random_uuid() for the uuid primary keys.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- People allowed into the inbox and their role (managed with db/staff.ts).
CREATE TABLE staff (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Subject from the identity provider; only invited identities have a row.
  idp_subject   text NOT NULL UNIQUE,
  role          text NOT NULL CHECK (role IN ('owner', 'member')),
  display_name  text NOT NULL CHECK (char_length(display_name) BETWEEN 1 AND 100),
  active        boolean NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- One row per project inquiry sent through the contact form.
CREATE TABLE inquiries (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Short reference shown to the visitor.
  public_ref      text NOT NULL UNIQUE,
  -- Idempotency-Key of the request, plus a digest of the body, so an identical
  -- retry is recognised and an edited body with the same key can be rejected.
  request_key     text NOT NULL UNIQUE,
  payload_digest  text NOT NULL,
  name            text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
  email           text NOT NULL CHECK (char_length(email) BETWEEN 3 AND 254),
  company         text CHECK (company IS NULL OR char_length(company) BETWEEN 1 AND 120),
  service         text NOT NULL CHECK (service IN ('ai', 'software', 'web', 'analytics', 'automation', 'unsure')),
  message         text NOT NULL CHECK (char_length(message) BETWEEN 20 AND 2000),
  -- Optional campaign tags (source, medium, campaign, content).
  attribution     jsonb,
  stage           text NOT NULL DEFAULT 'new'
                  CHECK (stage IN ('new', 'contacted', 'qualified', 'proposal', 'won', 'lost', 'spam')),
  closure_reason  text CHECK (closure_reason IS NULL OR char_length(closure_reason) <= 200),
  owner_id        uuid REFERENCES staff (id) ON DELETE SET NULL,
  next_action_at  timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  -- Row version for optimistic locking when staff edit at the same time.
  version         integer NOT NULL DEFAULT 1,
  -- Marking an inquiry as spam must say why.
  CONSTRAINT spam_needs_reason CHECK (stage <> 'spam' OR closure_reason IS NOT NULL)
);

-- Newest-first cursor pagination and inbox filters.
CREATE INDEX inquiries_created_idx ON inquiries (created_at DESC, id DESC);
CREATE INDEX inquiries_stage_idx ON inquiries (stage, created_at DESC);
CREATE INDEX inquiries_owner_idx ON inquiries (owner_id, created_at DESC);
CREATE INDEX inquiries_next_action_idx ON inquiries (next_action_at) WHERE next_action_at IS NOT NULL;
CREATE INDEX inquiries_source_idx ON inquiries ((attribution ->> 'source'));

-- Audit trail. Never copies raw form content; notes are staff-written and capped.
CREATE TABLE activity (
  id          bigserial PRIMARY KEY,
  inquiry_id  uuid NOT NULL REFERENCES inquiries (id) ON DELETE CASCADE,
  actor_id    uuid REFERENCES staff (id) ON DELETE SET NULL,
  action      text NOT NULL CHECK (action IN (
                'created', 'stage_changed', 'assigned', 'next_action_set', 'note_added',
                'notification_sent', 'notification_exhausted', 'notification_retried')),
  old_stage   text,
  new_stage   text,
  note        text CHECK (note IS NULL OR char_length(note) <= 1000),
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX activity_inquiry_time_idx ON activity (inquiry_id, created_at);

-- Transactional outbox for notifications.
CREATE TABLE outbox (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inquiry_id        uuid NOT NULL REFERENCES inquiries (id) ON DELETE CASCADE,
  event_type        text NOT NULL,
  -- pending -> processing (leased by the worker) -> sent, or exhausted after too many failures.
  state             text NOT NULL DEFAULT 'pending'
                    CHECK (state IN ('pending', 'processing', 'sent', 'exhausted')),
  attempts          integer NOT NULL DEFAULT 0,
  next_attempt_at   timestamptz NOT NULL DEFAULT now(),
  lease_expires_at  timestamptz,
  provider_ref      text,
  error_category    text,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  -- At most one notification of each type per inquiry.
  UNIQUE (inquiry_id, event_type)
);
-- Lets the worker find due messages quickly.
CREATE INDEX outbox_due_idx ON outbox (next_attempt_at) WHERE state IN ('pending', 'processing');

-- Shared fixed-window rate limiter (works across app instances).
CREATE TABLE rate_limits (
  bucket        text NOT NULL,
  window_start  timestamptz NOT NULL,
  hits          integer NOT NULL DEFAULT 0,
  PRIMARY KEY (bucket, window_start)
);

-- Worker liveness for monitoring.
CREATE TABLE worker_heartbeats (
  worker      text PRIMARY KEY,
  beat_at     timestamptz NOT NULL DEFAULT now()
);
