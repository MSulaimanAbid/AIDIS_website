/**
 * @file JSON API for project inquiries: POST /api/inquiries (roadmap §9.2).
 *
 * What it does: checks the request (JSON content type, Idempotency-Key, body
 * size, valid JSON object), hands the brief to the shared submit logic and
 * maps its result to an HTTP status and a small JSON reply.
 *
 * Why it exists: the contact form sends briefs here from the browser
 * (lib/inquiry-client.ts). Visitors without JavaScript use the server action
 * instead; both share the same validator and storage.
 */
import { isValidRequestKey } from "@/lib/server/digest";
import { submitInquiry } from "@/lib/server/inquiries";
import { logError } from "@/lib/server/log";
import { clientAddress } from "@/lib/server/rate-limit";

/** Largest accepted request body: 16 KiB (roadmap §10.1). */
const MAX_BODY_BYTES = 16 * 1024; // roadmap §10.1

/**
 * Builds a JSON response that is never cached.
 *
 * Input: `status`, the HTTP status; `body`, the JSON payload; `headers`, extra
 * headers (e.g. Retry-After).
 * Output: a Response with `Cache-Control: no-store`.
 *
 * Why: replies carry per-request results, so no cache may store or reuse them.
 */
const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });

/**
 * Reads the request body as text, up to MAX_BODY_BYTES.
 *
 * Input: `request`, the incoming request.
 * Output: the body text ("" when there is none), or null when it is too large.
 *
 * Why: refuses anything over the cap without buffering it all, so a huge body
 * cannot use up server memory.
 */
async function readCappedBody(request: Request): Promise<string | null> {
  // Fast reject when the client already declares a body that is too big.
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return null;
  if (!request.body) return "";
  // Read in chunks and stop as soon as the running total passes the cap,
  // because the declared length can be missing or wrong.
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BODY_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}

/**
 * POST /api/inquiries — JSON body + Idempotency-Key header (roadmap §9.2).
 *
 * Input: `request`, with `Content-Type: application/json`, an
 * `Idempotency-Key` header and a JSON object body (the brief fields, plus the
 * `website` honeypot field).
 * Output: a JSON response:
 * 201 new · 200 identical retry · 409 same key, different payload · 422 field errors ·
 * 429 rate limited · 413 too large · 415 not JSON · 400 malformed · 503 storage unavailable.
 *
 * Why: this is how the browser form stores a brief. The key lets a retry
 * after a timeout be recognised so the brief is stored only once.
 */
export async function POST(request: Request) {
  // Cheap checks first, before reading the body.
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return json(415, { error: "unsupported_media_type" });
  }
  const requestKey = request.headers.get("idempotency-key");
  if (!isValidRequestKey(requestKey)) {
    return json(400, { error: "invalid_idempotency_key" });
  }

  const text = await readCappedBody(request);
  if (text === null) return json(413, { error: "payload_too_large" });

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(text);
    // Only a plain JSON object is accepted; null, arrays and primitives count as malformed.
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error();
    body = parsed as Record<string, unknown>;
  } catch {
    return json(400, { error: "malformed_json" });
  }

  try {
    // "website" is the hidden honeypot field (bots fill it); it is kept out of the brief.
    const { website, ...payload } = body;
    const result = await submitInquiry({
      payload,
      requestKey,
      clientAddress: clientAddress(request.headers),
      honeypot: typeof website === "string" ? website : undefined,
    });
    switch (result.kind) {
      // Spam gets the same 201 as a real brief, so bots cannot tell they were caught.
      case "created":
      case "spam":
        return json(201, { reference: result.reference });
      case "duplicate":
        return json(200, { reference: result.reference });
      case "conflict":
        return json(409, { error: "idempotency_key_reused" });
      case "invalid":
        return json(422, { error: "validation_failed", fieldErrors: result.fieldErrors });
      case "rate-limited":
        return json(
          429,
          { error: "rate_limited", retryAfterSeconds: result.retryAfterSeconds },
          { "Retry-After": String(result.retryAfterSeconds) },
        );
    }
  } catch (error) {
    // Never echo internals or the request body.
    logError("inquiry_submit_failed", error);
    return json(503, { error: "temporarily_unavailable" }, { "Retry-After": "30" });
  }
}

/**
 * GET /api/inquiries — not supported.
 *
 * Input: none.
 * Output: a 405 JSON response with `Allow: POST`.
 *
 * Why: tells clients clearly that this endpoint only accepts POST.
 */
export function GET() {
  return json(405, { error: "method_not_allowed" }, { Allow: "POST" });
}
