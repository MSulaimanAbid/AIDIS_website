/**
 * @file Unit tests for the browser inquiry sender (lib/inquiry-client).
 *
 * What it does: replaces fetch with fakes and checks the request it builds,
 * how each server reply becomes an outcome, and when the Idempotency-Key is kept.
 *
 * Why it exists: the form relies on these outcomes to tell the visitor what
 * happened, and a wrong key choice could store a brief twice or block a retry.
 */
import { describe, expect, it, vi } from "vitest";
import { keyFor, sendInquiry } from "@/lib/inquiry-client";

/**
 * Builds a fake fetch that always answers with one reply.
 *
 * Input: `status`, the HTTP status; `body`, the JSON body; `headers`, optional response headers.
 * Output: a Vitest mock function returning that Response.
 *
 * Why: lets each check simulate a server answer without a network.
 */
const reply = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status, headers }));

// Covers key choice, the request shape, reply handling and failures.
describe("inquiry client", () => {
  // Proves the same body keeps its key, an edited body gets a new one, and a first send gets one.
  it("reuses the key for an identical retry and replaces it after an edit", () => {
    const last = { body: '{"a":1}', key: "k1" };
    expect(keyFor('{"a":1}', last)).toBe("k1");
    expect(keyFor('{"a":2}', last)).not.toBe("k1");
    expect(keyFor('{"a":1}', null)).toMatch(/.+/);
  });

  // Proves the URL, method, body and headers of the request.
  it("sends JSON with the Idempotency-Key", async () => {
    const fetchImpl = reply(201, { reference: "AID-TEST-0001" });
    await sendInquiry('{"x":1}', "key-1", { fetchImpl });
    // Read back the arguments the fake fetch was called with.
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/inquiries");
    expect(init.method).toBe("POST");
    expect(init.body).toBe('{"x":1}');
    expect(init.headers).toMatchObject({
      "Content-Type": "application/json",
      "Idempotency-Key": "key-1",
    });
  });

  // Proves every status (201, 200, 422, 429, 409, 503) maps to the right outcome.
  it("reads each reply", async () => {
    expect(await sendInquiry("{}", "k", { fetchImpl: reply(201, { reference: "R1" }) })).toEqual({
      kind: "success",
      reference: "R1",
      created: true,
    });
    expect(await sendInquiry("{}", "k", { fetchImpl: reply(200, { reference: "R1" }) })).toEqual({
      kind: "success",
      reference: "R1",
      created: false,
    });
    expect(
      await sendInquiry("{}", "k", {
        fetchImpl: reply(422, { fieldErrors: { name: "Required" } }),
      }),
    ).toEqual({ kind: "invalid", fieldErrors: { name: "Required" } });
    expect(
      // The wait time can come from the Retry-After header or from the body.
      await sendInquiry("{}", "k", { fetchImpl: reply(429, {}, { "Retry-After": "120" }) }),
    ).toEqual({ kind: "rate-limited", retryAfterSeconds: 120 });
    expect(
      await sendInquiry("{}", "k", { fetchImpl: reply(429, { retryAfterSeconds: 30 }) }),
    ).toEqual({ kind: "rate-limited", retryAfterSeconds: 30 });
    // 409 means the key was used for another body, so a fresh key is needed.
    expect(await sendInquiry("{}", "k", { fetchImpl: reply(409, {}) })).toEqual({
      kind: "unavailable",
      freshKey: true,
    });
    expect(await sendInquiry("{}", "k", { fetchImpl: reply(503, {}) })).toEqual({
      kind: "unavailable",
      freshKey: false,
    });
    // A success without a reference is not a confirmed delivery.
    expect(await sendInquiry("{}", "k", { fetchImpl: reply(201, {}) })).toEqual({
      kind: "unavailable",
      freshKey: false,
    });
  });

  // Proves a network error or timeout keeps the key, because the brief may have arrived.
  it("keeps the key after a network failure or timeout", async () => {
    const fail = vi.fn(async () => {
      throw new TypeError("network");
    });
    expect(await sendInquiry("{}", "k", { fetchImpl: fail })).toEqual({
      kind: "unavailable",
      freshKey: false,
    });
    // A fetch that never answers and only rejects when the timeout aborts it.
    const hang = vi.fn(
      (_url: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_, reject) =>
          init?.signal?.addEventListener("abort", () => reject(new Error("aborted"))),
        ),
    );
    expect(await sendInquiry("{}", "k", { fetchImpl: hang, timeoutMs: 10 })).toEqual({
      kind: "unavailable",
      freshKey: false,
    });
  });
});
