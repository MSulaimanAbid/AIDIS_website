import { isValidRequestKey } from "@/lib/server/digest";
import { submitInquiry } from "@/lib/server/inquiries";
import { logError } from "@/lib/server/log";
import { clientAddress } from "@/lib/server/rate-limit";

const MAX_BODY_BYTES = 16 * 1024; // roadmap §10.1

const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });

/** Reads the body as text, refusing anything over the cap without buffering it all. */
async function readCappedBody(request: Request): Promise<string | null> {
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return null;
  if (!request.body) return "";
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
 * 201 new · 200 identical retry · 409 same key, different payload · 422 field errors ·
 * 429 rate limited · 413 too large · 415 not JSON · 400 malformed · 503 storage unavailable.
 */
export async function POST(request: Request) {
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
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error();
    body = parsed as Record<string, unknown>;
  } catch {
    return json(400, { error: "malformed_json" });
  }

  try {
    const { website, ...payload } = body;
    const result = await submitInquiry({
      payload,
      requestKey,
      clientAddress: clientAddress(request.headers),
      honeypot: typeof website === "string" ? website : undefined,
    });
    switch (result.kind) {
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

export function GET() {
  return json(405, { error: "method_not_allowed" }, { Allow: "POST" });
}
