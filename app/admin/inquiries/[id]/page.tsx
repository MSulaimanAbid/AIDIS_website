/**
 * @file Staff detail page for one inquiry (/admin/inquiries/[id]).
 *
 * What it does: shows the visitor's project brief, the notes and activity log,
 * and forms to change the stage, owner and next action, retry a failed
 * notification email and (owners only) delete the inquiry. Messages after a
 * change come from the `?done=` / `?error=` query set by the server actions.
 *
 * Why it exists: this is where staff work an inquiry. The forms post to the
 * server actions in app/admin/inquiries/actions.ts, so it works without
 * JavaScript.
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import {
  addNoteAction,
  assignOwnerAction,
  changeStageAction,
  deleteInquiryAction,
  retryNotificationAction,
  setNextActionAction,
} from "@/app/admin/inquiries/actions";
import { Forbidden } from "@/components/admin/Forbidden";
import { stageTone } from "@/components/admin/stage-tone";
import { Alert } from "@/components/ui/Alert";
import { Button, TextLink } from "@/components/ui/Button";
import { StatusLabel } from "@/components/ui/StatusLabel";
import { services } from "@/content/services";
import {
  CLOSURE_REASON_MAX,
  formatStaffTime,
  NOTE_MAX,
  stageLabel,
  stages,
  toStaffLocalInput,
  type Stage,
} from "@/lib/inbox-shared";
import { requireStaffPage } from "@/lib/server/auth";
import { getInquiry, listActiveStaff } from "@/lib/server/inbox";

export const metadata: Metadata = { title: "Inquiry" };

/** Success messages, keyed by the `?done=` code each server action redirects with. */
const done: Record<string, string> = {
  stage: "Stage updated.",
  owner: "Owner updated.",
  "next-action": "Next action saved.",
  note: "Note added.",
  retry: "Notification queued to send again.",
};
/** Error messages, keyed by the `?error=` code each server action redirects with. */
const errors: Record<string, string> = {
  stale:
    "This inquiry changed since you opened it, so your change was not saved. Review the latest version below and try again.",
  invalid:
    "That change isn’t valid. Spam needs a closure reason, the new stage must differ from the current one, and notes must be 1–1,000 characters.",
  forbidden: "Your role can’t make that change.",
  unavailable: "The change could not be saved. Please try again.",
  confirm: "Tick the confirmation box to delete this inquiry.",
};

/**
 * Turns each activity-log action code into a readable line.
 * Each entry takes the activity's old and new stage and returns the text;
 * unknown codes fall back to the raw code where it is rendered.
 */
const activityText: Record<
  string,
  (a: { oldStage: string | null; newStage: string | null }) => string
> = {
  created: () => "Inquiry received",
  stage_changed: (a) =>
    `Stage changed from ${stageLabel[a.oldStage as Stage] ?? a.oldStage} to ${stageLabel[a.newStage as Stage] ?? a.newStage}`,
  assigned: () => "Owner changed",
  next_action_set: () => "Next action updated",
  note_added: () => "Note",
  notification_sent: () => "Notification email sent",
  notification_exhausted: () => "Notification failed after all retries",
  notification_retried: () => "Notification retry requested",
};

/** Shared classes for the select and input controls in the side forms. */
const field =
  "mt-1 block min-h-11 w-full rounded-control border border-control bg-raised px-3 text-label";

/**
 * A titled card that groups one part of the page.
 *
 * Input: `title`, the heading text; `children`, the panel content.
 * Output: a <section> labelled by its <h2> heading.
 *
 * Why: gives every panel the same look and an accessible name for screen readers.
 */
function Panel({ title, children }: { title: string; children: ReactNode }) {
  // Build a heading id from the title (e.g. "Notes and activity" -> "panel-notes-and-activity").
  const id = `panel-${title.toLowerCase().replace(/\W+/g, "-")}`;
  return (
    <section aria-labelledby={id} className="rounded-card border border-line bg-surface p-5">
      <h2 id={id} className="text-label font-medium text-ink">
        {title}
      </h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

/**
 * Hidden form fields that tell a server action which inquiry to change.
 *
 * Input: `id`, the inquiry id; `version`, the inquiry's current version (optional).
 * Output: hidden `id` and, when given, `version` inputs.
 *
 * Why: every form needs the id; forms that overwrite data also send the version
 * so the server can reject the change if someone else edited the inquiry first.
 */
function Hidden({ id, version }: { id: string; version?: number }) {
  return (
    <>
      <input type="hidden" name="id" value={id} />
      {version !== undefined && <input type="hidden" name="version" value={version} />}
    </>
  );
}

/**
 * Loads and renders one inquiry with all its panels and forms.
 *
 * Input: `params`, a promise of the route's `{ id }`; `searchParams`, a promise
 * of the query string (`done` / `error` status codes).
 * Output: the inquiry page content, a Forbidden notice if the user is not
 * allowed in, or a 404 if the inquiry does not exist.
 *
 * Why: the data loading lives in its own async component so the page can wrap
 * it in Suspense and show a loading line while it runs.
 */
async function Detail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // A string result is the reason access was refused, not a staff record.
  const staff = await requireStaffPage();
  if (typeof staff === "string") return <Forbidden reason={staff} />;
  const [{ id }, query] = await Promise.all([params, searchParams]);
  // Load the inquiry and the staff list (for the owner dropdown) in parallel.
  const [inquiry, team] = await Promise.all([getInquiry(id), listActiveStaff()]);
  if (!inquiry) notFound();

  // Only owners see the delete panel and the notification retry button;
  // the server actions check the role again.
  const isOwner = staff.role === "owner";
  // Only known codes show a message; anything else in the URL is ignored.
  const doneMsg = typeof query.done === "string" ? done[query.done] : undefined;
  const errorMsg = typeof query.error === "string" ? errors[query.error] : undefined;
  // Show the service's title; fall back to "Not sure yet" or the raw slug.
  const service =
    services.find((s) => s.slug === inquiry.service)?.title ??
    (inquiry.service === "unsure" ? "Not sure yet" : inquiry.service);
  const n = inquiry.notification;

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-h2 text-ink">
          {inquiry.publicRef} · {inquiry.name}
        </h1>
        <StatusLabel tone={stageTone[inquiry.stage]}>{stageLabel[inquiry.stage]}</StatusLabel>
      </div>

      <div
        // Result of the last change, announced politely to screen readers.
        className="mt-4 flex flex-col gap-3"
        aria-live="polite"
      >
        {doneMsg && (
          <Alert tone="success" role="status">
            {doneMsg}
          </Alert>
        )}
        {errorMsg && (
          <Alert tone="error" role="alert">
            {errorMsg}
          </Alert>
        )}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="flex flex-col gap-6">
          <Panel title="Project brief">
            <dl className="grid gap-x-6 gap-y-3 text-sm leading-5 sm:grid-cols-2">
              <div>
                <dt className="text-muted">Email</dt>
                <dd>
                  <a
                    // Opens a reply with the inquiry reference in the subject.
                    href={`mailto:${inquiry.email}?subject=${encodeURIComponent(`Your AIDIS project brief ${inquiry.publicRef}`)}`}
                    className="font-medium break-all text-lavender underline underline-offset-4"
                  >
                    {inquiry.email}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-muted">Company</dt>
                <dd>{inquiry.company ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-muted">Service</dt>
                <dd>{service}</dd>
              </div>
              <div>
                <dt className="text-muted">Received</dt>
                <dd>{formatStaffTime(inquiry.createdAt)}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-muted">Campaign tags</dt>
                <dd>
                  {
                    // Campaign tags shown as "key: value · key: value".
                    inquiry.attribution
                      ? Object.entries(inquiry.attribution)
                          .map(([k, v]) => `${k}: ${v}`)
                          .join(" · ")
                      : "None"
                  }
                </dd>
              </div>
            </dl>
            {/* Visitor text is rendered as plain text (React escapes it); line breaks preserved. */}
            <p className="mt-5 rounded-control bg-surface p-4 text-label [overflow-wrap:anywhere] whitespace-pre-wrap">
              {inquiry.message}
            </p>
          </Panel>

          <Panel title="Notes and activity">
            <form action={addNoteAction} className="flex flex-col gap-2">
              <Hidden id={inquiry.id} />
              <label htmlFor="note" className="text-sm leading-5 font-medium">
                Add a note
              </label>
              <textarea
                id="note"
                name="note"
                required
                maxLength={NOTE_MAX}
                rows={3}
                aria-describedby="note-hint"
                className="rounded-control border border-line p-3 text-label"
              />
              <p id="note-hint" className="text-sm leading-5 text-muted">
                Up to 1,000 characters. Don’t paste passwords or customer records.
              </p>
              <div>
                <Button type="submit" variant="secondary">
                  Add note
                </Button>
              </div>
            </form>
            <ol className="mt-6 flex flex-col gap-4 border-l-2 border-line pl-4">
              {inquiry.activity.map((a) => (
                <li key={a.id} className="text-sm leading-5">
                  <p className="font-medium text-ink">
                    {
                      // Unknown action codes are shown as-is.
                      (activityText[a.action] ?? (() => a.action))(a)
                    }
                  </p>
                  <p className="text-muted">
                    {formatStaffTime(a.createdAt)}
                    {a.actorName ? ` · ${a.actorName}` : ""}
                  </p>
                  {a.note && (
                    <p className="mt-1 [overflow-wrap:anywhere] whitespace-pre-wrap">{a.note}</p>
                  )}
                </li>
              ))}
            </ol>
          </Panel>
        </div>

        <div className="flex flex-col gap-6">
          <Panel title="Stage">
            <form action={changeStageAction} className="flex flex-col gap-3">
              <Hidden id={inquiry.id} version={inquiry.version} />
              <label className="text-sm leading-5 font-medium">
                Move to
                <select name="stage" defaultValue={inquiry.stage} className={field}>
                  {stages.map((s) => (
                    <option key={s} value={s}>
                      {stageLabel[s]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm leading-5 font-medium">
                Closure reason <span className="font-normal text-muted">(required for Spam)</span>
                <input
                  name="reason"
                  maxLength={CLOSURE_REASON_MAX}
                  defaultValue={inquiry.closureReason ?? ""}
                  className={field}
                />
              </label>
              <p className="text-sm leading-5 text-muted">
                Qualified = a recurring problem, a desired result and a realistic next discussion.
              </p>
              <div>
                <Button type="submit">Update stage</Button>
              </div>
            </form>
          </Panel>

          <Panel title="Owner and follow-up">
            <form action={assignOwnerAction} className="flex flex-col gap-3">
              <Hidden id={inquiry.id} version={inquiry.version} />
              <label className="text-sm leading-5 font-medium">
                Owner
                <select name="ownerId" defaultValue={inquiry.ownerId ?? ""} className={field}>
                  <option value="">Unassigned</option>
                  {team.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.display_name}
                    </option>
                  ))}
                </select>
              </label>
              <div>
                <Button type="submit" variant="secondary">
                  Save owner
                </Button>
              </div>
            </form>
            <form action={setNextActionAction} className="mt-5 flex flex-col gap-3">
              <Hidden id={inquiry.id} version={inquiry.version} />
              <label className="text-sm leading-5 font-medium">
                Next action (PKT)
                <input
                  type="datetime-local"
                  name="nextActionAt"
                  defaultValue={inquiry.nextActionAt ? toStaffLocalInput(inquiry.nextActionAt) : ""}
                  className={field}
                />
              </label>
              <div>
                <Button type="submit" variant="secondary">
                  Save next action
                </Button>
              </div>
            </form>
          </Panel>

          <Panel
            // Shows one of: no event, failed for good (with retry for owners), sent, queued, or retrying.
            title="Notification"
          >
            {!n ? (
              <p className="text-sm leading-5 text-muted">No notification event.</p>
            ) : n.state === "exhausted" ? (
              <>
                <StatusLabel tone="danger">Failed after {n.attempts} attempts</StatusLabel>
                <p className="mt-2 text-sm leading-5 text-muted">
                  The inquiry is saved; only the email failed
                  {n.errorCategory ? ` (${n.errorCategory})` : ""}.
                </p>
                {isOwner ? (
                  <form action={retryNotificationAction} className="mt-3">
                    <Hidden id={inquiry.id} />
                    <Button type="submit" variant="secondary">
                      Retry notification
                    </Button>
                  </form>
                ) : (
                  <p className="mt-2 text-sm leading-5 text-muted">An owner can retry it.</p>
                )}
              </>
            ) : (
              <p className="text-sm leading-5">
                {n.state === "sent"
                  ? "Sent."
                  : n.attempts === 0
                    ? `Queued to send (${formatStaffTime(n.nextAttemptAt)}).`
                    : `Attempt ${n.attempts} failed; next try ${formatStaffTime(n.nextAttemptAt)}.`}
              </p>
            )}
          </Panel>

          {isOwner && (
            <Panel title="Remove inquiry">
              <form action={deleteInquiryAction} className="flex flex-col gap-3">
                <Hidden id={inquiry.id} version={inquiry.version} />
                <label className="flex items-start gap-2 text-sm leading-5">
                  <input
                    type="checkbox"
                    name="confirm"
                    value="yes"
                    className="mt-0.5 size-5 accent-primary"
                  />
                  Permanently delete this inquiry, its notes and queued tasks.
                </label>
                <div>
                  <Button
                    type="submit"
                    variant="secondary"
                    className="border-danger-fg text-danger-fg"
                  >
                    Delete inquiry
                  </Button>
                </div>
              </form>
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}

/**
 * The route's page component.
 *
 * Input: `props`, Next.js page props with `params` ({ id }) and `searchParams`.
 * Output: a back link to the inbox and the inquiry detail, with a loading line
 * shown while the detail loads.
 *
 * Why: renders the static frame at once and streams the data-dependent part
 * inside Suspense.
 */
export default function InquiryPage(props: PageProps<"/admin/inquiries/[id]">) {
  return (
    <div className="container-site py-10">
      <TextLink href="/admin/inquiries">Back to inbox</TextLink>
      <div className="mt-4">
        <Suspense fallback={<p className="text-muted">Loading inquiry…</p>}>
          <Detail params={props.params} searchParams={props.searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
