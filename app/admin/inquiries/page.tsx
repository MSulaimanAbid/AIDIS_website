/**
 * @file Staff inquiry inbox (/admin/inquiries).
 *
 * What it does: lists inquiries newest first in a table, with filters for
 * stage, owner, source and overdue follow-up, plus "older / newest" paging.
 * It also shows the result message after an inquiry is deleted or not found.
 *
 * Why it exists: it is the staff team's daily view of incoming project briefs.
 * Filters use a plain GET form, so they work without JavaScript and every
 * filtered view is a shareable URL.
 */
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

/**
 * Turns a service slug into its display title.
 *
 * Input: `slug`, the service slug stored on the inquiry.
 * Output: the service's title, "Not sure yet" for "unsure", or the raw slug.
 *
 * Why: the table shows readable service names instead of slugs.
 */
const serviceTitle = (slug: string) =>
  services.find((s) => s.slug === slug)?.title ?? (slug === "unsure" ? "Not sure yet" : slug);

/** The page's query string as Next.js provides it. */
type Search = Record<string, string | string[] | undefined>;

/**
 * Reads a query value only when it appears once.
 *
 * Input: `v`, a query value (string, array of repeats, or undefined).
 * Output: the string, or undefined for missing or repeated values.
 *
 * Why: a tampered URL with repeated keys is ignored instead of breaking the filters.
 */
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

/** Shared classes for the filter dropdowns. */
const selectClasses =
  "mt-1 block min-h-11 w-full rounded-control border border-control bg-raised px-3 text-label";

/**
 * Loads and renders the filter form, the inquiry table and paging links.
 *
 * Input: `searchParams`, a promise of the query string (filters, `cursor`,
 * and `done` / `error` status codes).
 * Output: the inbox content, or a Forbidden notice if the user is not allowed in.
 *
 * Why: the data loading lives in its own async component so the page can wrap
 * it in Suspense and show a loading line while it runs.
 */
async function Inbox({ searchParams }: { searchParams: Promise<Search> }) {
  // A string result is the reason access was refused, not a staff record.
  const staff = await requireStaffPage();
  if (typeof staff === "string") return <Forbidden reason={staff} />;
  const params = await searchParams;

  // Build the filters from the URL; an unknown stage is ignored rather than trusted.
  const stageParam = one(params.stage);
  const filters: InboxFilters = {
    stage: stageParam && isStage(stageParam) ? stageParam : undefined,
    owner: one(params.owner),
    source: one(params.source),
    overdue: one(params.overdue) === "1",
    cursor: one(params.cursor),
  };
  // True when any filter is on: shows "Clear" and changes the empty-state text.
  const filtered = !!(filters.stage || filters.owner || filters.source || filters.overdue);

  // Load the page of inquiries, the staff list and the known sources in parallel.
  const [{ items, nextCursor }, team, sources] = await Promise.all([
    listInquiries(filters, staff.id),
    listActiveStaff(),
    listSources(),
  ]);

  // Link to the next (older) page: keep the current filters, swap in the new cursor.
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
        <Alert
          // Set by the delete action; "not-found" below is set by actions that found no inquiry.
          tone="success"
          role="status"
          className="mt-6"
        >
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
        <label className="text-label font-medium">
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
        <label className="text-label font-medium">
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
        <label className="text-label font-medium">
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
        <label className="flex min-h-11 items-center gap-2 text-label font-medium">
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
          <p className="text-h3 font-medium text-ink">
            {filtered ? "No inquiries match these filters" : "No inquiries yet"}
          </p>
          <p className="mt-2 text-muted">
            {filtered
              ? "Try clearing a filter."
              : "New project briefs from the contact form will appear here."}
          </p>
        </div>
      ) : (
        // Focusable scroll region so keyboard users can scroll the wide table sideways.
        <div
          role="region"
          aria-label="Inquiries table (scrolls sideways on small screens)"
          tabIndex={0}
          className="mt-6 overflow-x-auto rounded-card border border-line bg-surface"
        >
          <table className="w-full min-w-[56rem] text-left text-sm leading-5">
            <caption className="sr-only">Inquiries, newest first</caption>
            <thead className="bg-surface">
              <tr>
                {["Received", "From", "Service", "Stage", "Owner", "Next action", "Alerts"].map(
                  (h) => (
                    <th key={h} scope="col" className="px-4 py-3 font-medium">
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.map((i) => (
                <tr key={i.id} className="hover:bg-raised">
                  <td className="px-4 py-3 whitespace-nowrap">
                    <Link
                      href={`/admin/inquiries/${i.id}`}
                      className="font-medium text-lavender underline underline-offset-4"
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
                  <td
                    // Flags failed or still-pending notification emails.
                    className="px-4 py-3"
                  >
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

      <nav
        // "Newest" returns to the first page when paged; an empty span keeps "Older" on the right.
        aria-label="Pagination"
        className="mt-6 flex justify-between gap-4"
      >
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

/**
 * The route's page component.
 *
 * Input: `props`, Next.js page props with `searchParams`.
 * Output: the page heading and the inbox, with a loading line shown while it loads.
 *
 * Why: renders the static heading at once and streams the data-dependent
 * inbox inside Suspense.
 */
export default function InquiriesPage(props: PageProps<"/admin/inquiries">) {
  return (
    <div className="container-site py-10">
      <h1 className="text-h2 text-ink">Inquiries</h1>
      <p className="mt-1 text-muted">
        Review unassigned leads daily, even when email notifications look healthy.
      </p>
      <Suspense fallback={<p className="mt-6 text-muted">Loading inquiries…</p>}>
        <Inbox searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
