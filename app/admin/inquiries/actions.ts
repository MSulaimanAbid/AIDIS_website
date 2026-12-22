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

type Outcome = "ok" | "stale" | "not-found" | "invalid";

const str = (fd: FormData, key: string) => String(fd.get(key) ?? "");
const detailUrl = (id: string, query: string) =>
  `/admin/inquiries/${encodeURIComponent(id)}?${query}`;

/**
 * Wraps every staff mutation: authorise (origin + session + active + role), run, then redirect
 * with a short status code the page turns into a message. `redirect` is called outside try/catch
 * because it works by throwing.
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
    target =
      outcome === "ok"
        ? detailUrl(id, `done=${success}`)
        : outcome === "not-found"
          ? "/admin/inquiries?error=not-found"
          : detailUrl(id, `error=${outcome}`);
  } catch (error) {
    if (error instanceof AuthError) {
      target = error.status === 401 ? "/admin/sign-in" : detailUrl(id, "error=forbidden");
    } else {
      logError("inbox_mutation_failed", error);
      target = detailUrl(id, "error=unavailable");
    }
  }
  redirect(target);
}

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

export async function assignOwnerAction(formData: FormData) {
  await run(formData, "any", "owner", (id, staffId) => {
    const owner = str(formData, "ownerId");
    return assignOwner(id, Number(str(formData, "version")), owner || null, staffId);
  });
}

export async function setNextActionAction(formData: FormData) {
  await run(formData, "any", "next-action", (id, staffId) => {
    const raw = str(formData, "nextActionAt");
    const at = raw ? parseStaffLocalTime(raw) : null;
    if (raw && !at) return Promise.resolve("invalid");
    return setNextAction(id, Number(str(formData, "version")), at, staffId);
  });
}

export async function addNoteAction(formData: FormData) {
  await run(formData, "any", "note", (id, staffId) => addNote(id, str(formData, "note"), staffId));
}

export async function retryNotificationAction(formData: FormData) {
  await run(formData, "owner", "retry", (id, staffId) => retryNotification(id, staffId));
}

export async function deleteInquiryAction(formData: FormData) {
  const id = str(formData, "id");
  let target = "/admin/inquiries?done=deleted";
  try {
    const staff = await requireStaffAction("owner");
    if (str(formData, "confirm") !== "yes") {
      target = detailUrl(id, "error=confirm");
    } else {
      const outcome = await deleteInquiry(id, Number(str(formData, "version")), staff.id);
      if (outcome !== "ok") target = detailUrl(id, `error=${outcome}`);
    }
  } catch (error) {
    if (error instanceof AuthError) {
      target = error.status === 401 ? "/admin/sign-in" : detailUrl(id, "error=forbidden");
    } else {
      logError("inbox_delete_failed", error);
      target = detailUrl(id, "error=unavailable");
    }
  }
  redirect(target);
}
