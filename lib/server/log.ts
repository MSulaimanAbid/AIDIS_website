import "server-only";

/**
 * Structured logging that never includes request bodies or personal data: only an event name,
 * an error class/code and optional non-sensitive context (ids, counts).
 */
export function logError(
  event: string,
  error: unknown,
  context: Record<string, string | number> = {},
) {
  const e = error as { name?: string; code?: string };
  console.error(
    JSON.stringify({ level: "error", event, error: e?.name ?? "Error", code: e?.code, ...context }),
  );
}

export function logInfo(event: string, context: Record<string, string | number | boolean> = {}) {
  console.log(JSON.stringify({ level: "info", event, ...context }));
}
