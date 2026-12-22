import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Forbidden } from "@/components/admin/Forbidden";
import { Alert } from "@/components/ui/Alert";
import { buttonClasses } from "@/components/ui/Button";
import { stageTone } from "@/components/admin/stage-tone";
import { StatusLabel } from "@/components/ui/StatusLabel";
import { services } from "@/content/services";
import { formatStaffTime, isStage, stageLabel, stages } from "@/lib/inbox-shared";
import { requireStaffPage } from "@/lib/server/auth";
import { listActiveStaff, listInquiries, listSources, type InboxFilters } from "@/lib/server/inbox";

export const metadata: Metadata = { title: "Inquiry inbox" };

const serviceTitle = (slug: string) =>
  services.find((s) => s.slug === slug)?.title ?? (slug === "unsure" ? "Not sure yet" : slug);

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

const selectClasses =
  "mt-1 block min-h-11 w-full rounded-lg border border-line-strong bg-surface px-3 text-label";

async function Inbox({ searchParams }: { searchParams: Promise<Search> }) {
  const staff = await requireStaffPage();
  if (typeof staff === "string") return <Forbidden reason={staff} />;
  const params = await searchParams;

  const stageParam = one(params.stage);
  const filters: InboxFilters = {
    stage: stageParam && isStage(stageParam) ? stageParam : undefined,
    owner: one(params.owner),
    source: one(params.source),
    overdue: one(params.overdue) === "1",
    cursor: one(params.cursor),
  };
  const filtered = !!(filters.stage || filters.owner || filters.source || filters.overdue);

  const [{ items, nextCursor }, team, sources] = await Promise.all([
    listInquiries(filters, staff.id),
    listActiveStaff(),
    listSources(),
  ]);

  const nextHref = (() => {
    if (!nextCursor) return null;
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params))
      if (typeof v === "string" && k !== "cursor") q.set(k, v);
    q.set("cursor", nextCursor);
    return `/admin/inquiries?${q.toString()}`;
  })();

  return (
    <>
      {one(params.done) === "deleted" && (
        <Alert tone="success" role="status" className="mt-6">
          The inquiry and its notes were permanently removed.
        </Alert>
      )}
      {one(params.error) === "not-found" && (
        <Alert tone="error" role="alert" className="mt-6">
          That inquiry no longer exists.
        </Alert>
      )}

      {/* GET form: filters work without JavaScript and are shareable as URLs. */}
      <form
        method="get"
        aria-label="Filter inquiries"
        className="mt-6 grid gap-4 rounded-card border border-line bg-surface p-4 sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto] lg:items-end"
      >
        <label className="text-label font-semibold">
          Stage
          <select name="stage" defaultValue={filters.stage ?? ""} className={selectClasses}>
            <option value="">All stages</option>
            {stages.map((s) => (
              <option key={s} value={s}>
                {stageLabel[s]}
              </option>
            ))}
          </select>
        </label>
        <label className="text-label font-semibold">
          Owner
          <select name="owner" defaultValue={filters.owner ?? ""} className={selectClasses}>
            <option value="">Anyone</option>
            <option value="me">Me</option>
            <option value="unassigned">Unassigned</option>
            {team.map((t) => (
              <option key={t.id} value={t.id}>
                {t.display_name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-label font-semibold">
          Source
          <select name="source" defaultValue={filters.source ?? ""} className={selectClasses}>
            <option value="">All sources</option>
            <option value="direct">No campaign tag</option>
            {sources.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-h-11 items-center gap-2 text-label font-semibold">
          <input
            type="checkbox"
            name="overdue"
            value="1"
            defaultChecked={filters.overdue}
            className="size-5 accent-primary"
          />
          Overdue follow-up only
        </label>
        <div className="flex gap-2">
          <button type="submit" className={buttonClasses("primary", "md")}>
            Apply
          </button>
          {filtered && (
            <Link href="/admin/inquiries" className={buttonClasses("secondary", "md")}>
              Clear
            </Link>
          )}
        </div>
      </form>

      {items.length === 0 ? (
        <div className="mt-6 rounded-card border border-line bg-surface p-10 text-center">
          <p className="text-subtitle font-semibold text-white">
            {filtered ? "No inquiries match these filters" : "No inquiries yet"}
          </p>
          <p className="mt-2 text-muted">
            {filtered
              ? "Try clearing a filter."
              : "New project briefs from the contact form will appear here."}
          </p>
        </div>
      ) : (
        <div
          role="region"
          aria-label="Inquiries table (scrolls sideways on small screens)"
          tabIndex={0}
          className="mt-6 overflow-x-auto rounded-card border border-line bg-surface"
        >
          <table className="w-full min-w-[56rem] text-left text-sm leading-5">
            <caption className="sr-only">Inquiries, newest first</caption>
            <thead className="bg-lavender-50">
              <tr>
                {["Received", "From", "Service", "Stage", "Owner", "Next action", "Alerts"].map(
                  (h) => (
                    <th key={h} scope="col" className="px-4 py-3 font-semibold">
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.map((i) => (
                <tr key={i.id} className="hover:bg-lavender-50">
                  <td className="px-4 py-3 whitespace-nowrap">
                    <Link
                      href={`/admin/inquiries/${i.id}`}
                      className="font-semibold text-lavender underline underline-offset-4"
                    >
                      {i.publicRef}
                    </Link>
                    <div className="text-muted">{formatStaffTime(i.createdAt)}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium">{i.name}</div>
                    {i.company && <div className="text-muted">{i.company}</div>}
                  </td>
                  <td className="px-4 py-3">
                    {serviceTitle(i.service)}
                    {i.source && <div className="text-muted">via {i.source}</div>}
                  </td>
                  <td className="px-4 py-3">
                    <StatusLabel tone={stageTone[i.stage]}>{stageLabel[i.stage]}</StatusLabel>
                  </td>
                  <td className="px-4 py-3">
                    {i.ownerName ?? <span className="text-muted">Unassigned</span>}
                  </td>
                  <td className="px-4 py-3">
                    {i.nextActionAt ? (
                      formatStaffTime(i.nextActionAt)
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                    {i.overdue && (
                      <div className="mt-1">
                        <StatusLabel tone="warning">Overdue</StatusLabel>
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {i.notification === "exhausted" ? (
                      <StatusLabel tone="danger">Notification failed</StatusLabel>
                    ) : i.notification === "pending" || i.notification === "processing" ? (
                      <span className="text-muted">Notification pending</span>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <nav aria-label="Pagination" className="mt-6 flex justify-between gap-4">
        {filters.cursor ? (
          <Link href="/admin/inquiries" className={buttonClasses("secondary", "md")}>
            Newest inquiries
          </Link>
        ) : (
          <span />
        )}
        {nextHref && (
          <Link href={nextHref} className={buttonClasses("secondary", "md")}>
            Older inquiries
          </Link>
        )}
      </nav>
    </>
  );
}

export default function InquiriesPage(props: PageProps<"/admin/inquiries">) {
  return (
    <div className="container-site py-10">
      <h1 className="text-title-sm font-bold tracking-tight text-white">Inquiries</h1>
      <p className="mt-1 text-muted">
        Review unassigned leads daily, even when email notifications look healthy.
      </p>
      <Suspense fallback={<p className="mt-6 text-muted">Loading inquiries…</p>}>
        <Inbox searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
