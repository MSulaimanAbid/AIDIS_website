/**
 * @file Server actions behind the forms on the inquiry detail page.
 *
 * What it does: changes an inquiry's stage, owner or next action, adds notes,
 * retries a failed notification email and deletes inquiries. Each action checks
 * the staff member's session and role, runs the change, then redirects back
 * with a short status code that the page turns into a message.
 *
 * Why it exists: the staff inbox uses plain HTML forms, so every change runs on
 * the server, works without JavaScript and is always authorised first.
 */
"use server";

import { redirect } from "next/navigation";
import { isStage, parseStaffLocalTime } from "@/lib/inbox-shared";
import { AuthError, requireStaffAction, type StaffRole } from "@/lib/server/auth";
import {
  addNote,
  assignOwner,
  changeStage,
  deleteInquiry,
  retryNotification,
  setNextAction,
} from "@/lib/server/inbox";
import { logError } from "@/lib/server/log";

/** The result of a mutation; anything but "ok" becomes `?error=<outcome>`. */
type Outcome = "ok" | "stale" | "not-found" | "invalid";

/**
 * Reads a form field as a string.
 *
 * Input: `fd`, the submitted form; `key`, the field name.
 * Output: the field's value, or "" when it is missing.
 *
 * Why: keeps every action's field reads short and never null.
 */
const str = (fd: FormData, key: string) => String(fd.get(key) ?? "");

/**
 * Builds the URL of an inquiry's detail page with a status query.
 *
 * Input: `id`, the inquiry id; `query`, e.g. "done=stage" or "error=stale".
 * Output: a path like "/admin/inquiries/<id>?done=stage".
 *
 * Why: every action redirects back to the detail page; the id is encoded so a
 * tampered value cannot break the URL.
 */
const detailUrl = (id: string, query: string) =>
  `/admin/inquiries/${encodeURIComponent(id)}?${query}`;

/**
 * Wraps every staff mutation: authorise, run, then redirect.
 *
 * Input: `formData`, the submitted form (must contain `id`); `role`, the role
 * required ("owner") or "any" staff role; `success`, the status code used on
 * success (e.g. "stage"); `mutate`, the change to run, given the inquiry id and
 * the staff member's id, which resolves to an Outcome.
 * Output: never returns normally; always redirects.
 *
 * Why: authorisation (origin + session + active + role), error logging and the
 * status-code redirect are the same for every action, so they live here once.
 * `redirect` is called outside try/catch because it works by throwing.
 */
async function run(
  formData: FormData,
  role: StaffRole | "any",
  success: string,
  mutate: (id: string, staffId: string) => Promise<Outcome>,
) {
  const id = str(formData, "id");
  let target: string;
  try {
    const staff = await requireStaffAction(role);
    const outcome = await mutate(id, staff.id);
    // A missing inquiry goes back to the inbox list; other failures stay on
    // the detail page so the staff member sees the message there.
    target =
      outcome === "ok"
        ? detailUrl(id, `done=${success}`)
        : outcome === "not-found"
          ? "/admin/inquiries?error=not-found"
          : detailUrl(id, `error=${outcome}`);
  } catch (error) {
    if (error instanceof AuthError) {
      // 401 = not signed in, so go to sign-in; otherwise the role is not allowed.
      target = error.status === 401 ? "/admin/sign-in" : detailUrl(id, "error=forbidden");
    } else {
      // Unexpected failure (e.g. database down): log it and show a generic message.
      logError("inbox_mutation_failed", error);
      target = detailUrl(id, "error=unavailable");
    }
  }
  redirect(target);
}

/**
 * Moves an inquiry to a new stage.
 *
 * Input: `formData` with `id`, `version`, `stage` and an optional `reason`
 * (a closure reason, required for Spam).
 * Output: never returns normally; redirects with `done=stage` or an error code.
 *
 * Why: the "Update stage" form posts here. An unknown stage is rejected as
 * "invalid" before touching the database; `version` lets the server reject
 * the change if the inquiry was edited since the page was opened.
 */
export async function changeStageAction(formData: FormData) {
  await run(formData, "any", "stage", (id, staffId) => {
    const stage = str(formData, "stage");
    if (!isStage(stage)) return Promise.resolve("invalid");
    return changeStage(
      id,
      Number(str(formData, "version")),
      stage,
      str(formData, "reason"),
      staffId,
    );
  });
}

/**
 * Assigns or clears an inquiry's owner.
 *
 * Input: `formData` with `id`, `version` and `ownerId` ("" means unassigned).
 * Output: never returns normally; redirects with `done=owner` or an error code.
 *
 * Why: the "Save owner" form posts here.
 */
export async function assignOwnerAction(formData: FormData) {
  await run(formData, "any", "owner", (id, staffId) => {
    const owner = str(formData, "ownerId");
    // An empty choice ("Unassigned") is stored as no owner.
    return assignOwner(id, Number(str(formData, "version")), owner || null, staffId);
  });
}

/**
 * Sets or clears an inquiry's next follow-up time.
 *
 * Input: `formData` with `id`, `version` and `nextActionAt` (a datetime-local
 * value in staff local time, PKT; "" clears it).
 * Output: never returns normally; redirects with `done=next-action` or an error code.
 *
 * Why: the "Save next action" form posts here. A value that cannot be parsed
 * is rejected as "invalid" instead of being silently cleared.
 */
export async function setNextActionAction(formData: FormData) {
  await run(formData, "any", "next-action", (id, staffId) => {
    const raw = str(formData, "nextActionAt");
    const at = raw ? parseStaffLocalTime(raw) : null;
    if (raw && !at) return Promise.resolve("invalid");
    return setNextAction(id, Number(str(formData, "version")), at, staffId);
  });
}

/**
 * Adds a staff note to an inquiry's activity.
 *
 * Input: `formData` with `id` and `note`.
 * Output: never returns normally; redirects with `done=note` or an error code.
 *
 * Why: the "Add note" form posts here. No version is sent, because adding a
 * note does not overwrite anything another staff member changed.
 */
export async function addNoteAction(formData: FormData) {
  await run(formData, "any", "note", (id, staffId) => addNote(id, str(formData, "note"), staffId));
}

/**
 * Queues a failed notification email to be sent again.
 *
 * Input: `formData` with `id`.
 * Output: never returns normally; redirects with `done=retry` or an error code.
 *
 * Why: the "Retry notification" button posts here; only owners may use it.
 */
export async function retryNotificationAction(formData: FormData) {
  await run(formData, "owner", "retry", (id, staffId) => retryNotification(id, staffId));
}

/**
 * Permanently deletes an inquiry.
 *
 * Input: `formData` with `id`, `version` and `confirm` (must be "yes", from
 * the confirmation checkbox).
 * Output: never returns normally; redirects to the inbox with `done=deleted` (or
 * `error=not-found` if it was already deleted), or back to the detail page with an error code.
 *
 * Why: the "Delete inquiry" form posts here; only owners may delete. It does
 * not use `run` because on success the detail page no longer exists, so it
 * redirects to the inbox list instead.
 */
export async function deleteInquiryAction(formData: FormData) {
  const id = str(formData, "id");
  let target = "/admin/inquiries?done=deleted";
  try {
    const staff = await requireStaffAction("owner");
    // Refuse to delete unless the confirmation box was ticked.
    if (str(formData, "confirm") !== "yes") {
      target = detailUrl(id, "error=confirm");
    } else {
      const outcome = await deleteInquiry(id, Number(str(formData, "version")), staff.id);
      // Already gone (e.g. another staff member deleted it first): the detail page would 404,
      // so go back to the inbox, which explains it, the same way `run` does.
      if (outcome === "not-found") target = "/admin/inquiries?error=not-found";
      else if (outcome !== "ok") target = detailUrl(id, `error=${outcome}`);
    }
  } catch (error) {
    if (error instanceof AuthError) {
      target = error.status === 401 ? "/admin/sign-in" : detailUrl(id, "error=forbidden");
    } else {
      logError("inbox_delete_failed", error);
      target = detailUrl(id, "error=unavailable");
    }
  }
  // Called outside try/catch because redirect works by throwing.
  redirect(target);
}
