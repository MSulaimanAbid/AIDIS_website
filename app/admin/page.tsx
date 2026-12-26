/**
 * @file The /admin index route.
 *
 * What it does: sends anyone who opens /admin straight to the inquiry inbox.
 *
 * Why it exists: the inbox is the only staff home page, so /admin has no
 * content of its own.
 */
import { redirect } from "next/navigation";

/**
 * Redirects /admin to /admin/inquiries.
 *
 * Input: none.
 * Output: never renders; always redirects.
 *
 * Why: gives /admin a working URL that lands on the inbox.
 */
export default function AdminIndex() {
  redirect("/admin/inquiries");
}
