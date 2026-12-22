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

const done: Record<string, string> = {
  stage: "Stage updated.",
  owner: "Owner updated.",
  "next-action": "Next action saved.",
  note: "Note added.",
  retry: "Notification queued to send again.",
};
const errors: Record<string, string> = {
  stale:
    "This inquiry changed since you opened it, so your change was not saved. Review the latest version below and try again.",
  invalid:
    "That change isn’t valid. Spam needs a closure reason, the new stage must differ from the current one, and notes must be 1–1,000 characters.",
  forbidden: "Your role can’t make that change.",
  unavailable: "The change could not be saved. Please try again.",
  confirm: "Tick the confirmation box to delete this inquiry.",
};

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

const field =
  "mt-1 block min-h-11 w-full rounded-lg border border-line-strong bg-surface px-3 text-label";

function Panel({ title, children }: { title: string; children: ReactNode }) {
  const id = `panel-${title.toLowerCase().replace(/\W+/g, "-")}`;
  return (
    <section aria-labelledby={id} className="rounded-card border border-line bg-surface p-5">
      <h2 id={id} className="text-label font-semibold text-white">
        {title}
      </h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Hidden({ id, version }: { id: string; version?: number }) {
  return (
    <>
      <input type="hidden" name="id" value={id} />
      {version !== undefined && <input type="hidden" name="version" value={version} />}
    </>
  );
}

async function Detail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const staff = await requireStaffPage();
  if (typeof staff === "string") return <Forbidden reason={staff} />;
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const [inquiry, team] = await Promise.all([getInquiry(id), listActiveStaff()]);
  if (!inquiry) notFound();

  const isOwner = staff.role === "owner";
  const doneMsg = typeof query.done === "string" ? done[query.done] : undefined;
  const errorMsg = typeof query.error === "string" ? errors[query.error] : undefined;
  const service =
    services.find((s) => s.slug === inquiry.service)?.title ??
    (inquiry.service === "unsure" ? "Not sure yet" : inquiry.service);
  const n = inquiry.notification;

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-title-sm font-bold tracking-tight text-white">
          {inquiry.publicRef} · {inquiry.name}
        </h1>
        <StatusLabel tone={stageTone[inquiry.stage]}>{stageLabel[inquiry.stage]}</StatusLabel>
      </div>

      <div className="mt-4 flex flex-col gap-3" aria-live="polite">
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
                    href={`mailto:${inquiry.email}?subject=${encodeURIComponent(`Your AIDIS project brief ${inquiry.publicRef}`)}`}
                    className="font-semibold break-all text-lavender underline underline-offset-4"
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
                  {inquiry.attribution
                    ? Object.entries(inquiry.attribution)
                        .map(([k, v]) => `${k}: ${v}`)
                        .join(" · ")
                    : "None"}
                </dd>
              </div>
            </dl>
            {/* Visitor text is rendered as plain text (React escapes it); line breaks preserved. */}
            <p className="mt-5 rounded-lg bg-lavender-50 p-4 text-label [overflow-wrap:anywhere] whitespace-pre-wrap">
              {inquiry.message}
            </p>
          </Panel>

          <Panel title="Notes and activity">
            <form action={addNoteAction} className="flex flex-col gap-2">
              <Hidden id={inquiry.id} />
              <label htmlFor="note" className="text-sm leading-5 font-semibold">
                Add a note
              </label>
              <textarea
                id="note"
                name="note"
                required
                maxLength={NOTE_MAX}
                rows={3}
                aria-describedby="note-hint"
                className="rounded-lg border border-line-strong p-3 text-label"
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
                  <p className="font-semibold text-white">
                    {(activityText[a.action] ?? (() => a.action))(a)}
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
              <label className="text-sm leading-5 font-semibold">
                Move to
                <select name="stage" defaultValue={inquiry.stage} className={field}>
                  {stages.map((s) => (
                    <option key={s} value={s}>
                      {stageLabel[s]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm leading-5 font-semibold">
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
              <label className="text-sm leading-5 font-semibold">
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
              <label className="text-sm leading-5 font-semibold">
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

          <Panel title="Notification">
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
