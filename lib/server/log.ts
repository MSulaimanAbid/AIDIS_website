/**
 * @file Structured JSON logging for server code.
 *
 * Why it exists: structured logging that never includes request bodies or
 * personal data: only an event name, an error class/code and optional
 * non-sensitive context (ids, counts). One JSON line per event is easy to
 * search in the hosting logs.
 */
import "server-only";

/**
 * Logs an error without its message or stack.
 *
 * Input: `event`, a short event name; `error`, the caught value; `context`,
 * optional non-sensitive ids/counts.
 * Output: none; writes one JSON line to stderr.
 *
 * Why: error messages can contain user data, so only the error's name and code
 * are recorded.
 */
export function logError(
  event: string,
  error: unknown,
  context: Record<string, string | number> = {},
) {
  // Read only `name` and `code`; the message is deliberately not logged.
  const e = error as { name?: string; code?: string };
  console.error(
    JSON.stringify({ level: "error", event, error: e?.name ?? "Error", code: e?.code, ...context }),
  );
}

/**
 * Logs an informational event.
 *
 * Input: `event`, a short event name; `context`, optional non-sensitive values.
 * Output: none; writes one JSON line to stdout.
 *
 * Why: records normal milestones (e.g. a digest sent) in the same searchable format.
 */
export function logInfo(event: string, context: Record<string, string | number | boolean> = {}) {
  console.log(JSON.stringify({ level: "info", event, ...context }));
}
