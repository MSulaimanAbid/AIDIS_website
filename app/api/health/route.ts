/**
 * @file Health check endpoint (GET /api/health) for uptime monitoring.
 *
 * What it does: answers 200 {"status":"ok"} when the app is running and the database answers a
 * trivial query, and 503 {"status":"unavailable"} when it does not.
 *
 * Why it exists: an uptime monitor (or the hosting platform) needs one address that says whether
 * the site can take inquiries. It reveals nothing else: no versions, hostnames, timings or error
 * details (those go to the server log only). /api responses are already no-store and noindex
 * (next.config.ts).
 */
import { connection } from "next/server";
import { db } from "@/lib/server/db";
import { logError } from "@/lib/server/log";

/**
 * Reports whether the site and its database are up.
 *
 * Input: none (a plain GET request).
 * Output: a JSON Response, 200 when healthy, 503 when the database cannot be reached.
 *
 * Why: lets monitoring alert on an outage before visitors notice failed inquiries.
 */
export async function GET() {
  // Run at request time: never prerender a health check at build time.
  await connection();
  try {
    await db().query("SELECT 1");
    return Response.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    // Details go to the server log, never to the caller.
    logError("health_check_failed", error);
    return Response.json(
      { status: "unavailable" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
