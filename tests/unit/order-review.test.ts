/**
 * @file Unit tests for the order-review (payment reconciliation) demo logic.
 *
 * What it does: checks the sample fixture totals and the matching rules in
 * lib/demos/order-review.
 *
 * Why it exists: the automation demo shows these exact numbers (roadmap §5.3),
 * and the rules must never present an unverified payment as a confirmed loss.
 */
import { describe, expect, it } from "vitest";
import { exceptionsFirst, reconcile, sampleOrders, samplePayments } from "@/lib/demos/order-review";

// Checks the fixed sample: 12 orders compared with their payments.
describe("order review fixture (roadmap §5.3)", () => {
  // Run once and share the result across the checks below.
  const { rows, summary } = reconcile(sampleOrders, samplePayments);

  // Proves the order ids run 1032 to 1043 in order.
  it("has 12 orders, 1032–1043", () => {
    expect(rows.map((r) => r.orderId)).toEqual(Array.from({ length: 12 }, (_, i) => 1032 + i));
  });

  // Proves the summary figures the demo shows.
  it("produces the agreed totals", () => {
    expect(summary).toEqual({
      orderCount: 12,
      expectedTotal: 16_500,
      receivedTotal: 14_000,
      differenceOnMatchedIds: 500,
      unverifiedTotal: 2_000,
      matchedCount: 10,
      exceptionCount: 2,
    });
  });

  // Proves an order paid less than expected is "short" with the gap.
  it("flags 1042 as short by 500 on a matched ID", () => {
    expect(rows.find((r) => r.orderId === 1042)).toEqual({
      orderId: 1042,
      expected: 4500,
      received: 4000,
      status: "short",
      difference: 500,
    });
  });

  // Proves a missing payment has no amount or difference, so it is not counted as lost.
  it("keeps 1043 unverified, never a confirmed loss", () => {
    const r = rows.find((row) => row.orderId === 1043)!;
    expect(r.status).toBe("missing-payment");
    expect(r.received).toBeNull();
    expect(r.difference).toBeNull();
  });

  // Proves problem rows come first, then the matches in id order.
  it("lists exceptions first, then the ten matches", () => {
    const ordered = exceptionsFirst(rows).map((r) => r.orderId);
    expect(ordered.slice(0, 2)).toEqual([1042, 1043]);
    expect(ordered.slice(2)).toEqual(Array.from({ length: 10 }, (_, i) => 1032 + i));
  });
});

// Checks the matching rules on small hand-made inputs.
describe("reconcile rules", () => {
  // Proves an overpayment is "over" (negative difference), not a match.
  it("requires both ID and amount agreement for a match", () => {
    const { rows } = reconcile([{ orderId: 1, expected: 100 }], [{ orderId: 1, received: 120 }]);
    expect(rows[0]).toMatchObject({ status: "over", difference: -20 });
  });

  // Proves a repeated id in payments or orders goes to manual review as "duplicate".
  it("sends duplicate IDs in either source to manual review without comparing amounts", () => {
    const dupPayment = reconcile(
      [{ orderId: 7, expected: 100 }],
      [
        { orderId: 7, received: 100 },
        { orderId: 7, received: 100 },
      ],
    );
    expect(dupPayment.rows[0]).toMatchObject({
      status: "duplicate",
      received: null,
      difference: null,
    });

    const dupOrder = reconcile(
      [
        { orderId: 8, expected: 100 },
        { orderId: 8, expected: 100 },
      ],
      [{ orderId: 8, received: 100 }],
    );
    expect(dupOrder.rows.every((r) => r.status === "duplicate")).toBe(true);
    expect(dupOrder.summary.matchedCount).toBe(0);
  });

  // Proves fractional amounts throw, since amounts are whole rupees.
  it("rejects non-integer amounts", () => {
    expect(() => reconcile([{ orderId: 1, expected: 10.5 }], [])).toThrow(/integer/);
  });
});
