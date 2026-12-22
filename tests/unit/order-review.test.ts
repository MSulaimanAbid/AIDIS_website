import { describe, expect, it } from "vitest";
import { exceptionsFirst, reconcile, sampleOrders, samplePayments } from "@/lib/demos/order-review";

describe("order review fixture (roadmap §5.3)", () => {
  const { rows, summary } = reconcile(sampleOrders, samplePayments);

  it("has 12 orders, 1032–1043", () => {
    expect(rows.map((r) => r.orderId)).toEqual(Array.from({ length: 12 }, (_, i) => 1032 + i));
  });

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

  it("flags 1042 as short by 500 on a matched ID", () => {
    expect(rows.find((r) => r.orderId === 1042)).toEqual({
      orderId: 1042,
      expected: 4500,
      received: 4000,
      status: "short",
      difference: 500,
    });
  });

  it("keeps 1043 unverified, never a confirmed loss", () => {
    const r = rows.find((row) => row.orderId === 1043)!;
    expect(r.status).toBe("missing-payment");
    expect(r.received).toBeNull();
    expect(r.difference).toBeNull();
  });

  it("lists exceptions first, then the ten matches", () => {
    const ordered = exceptionsFirst(rows).map((r) => r.orderId);
    expect(ordered.slice(0, 2)).toEqual([1042, 1043]);
    expect(ordered.slice(2)).toEqual(Array.from({ length: 10 }, (_, i) => 1032 + i));
  });
});

describe("reconcile rules", () => {
  it("requires both ID and amount agreement for a match", () => {
    const { rows } = reconcile([{ orderId: 1, expected: 100 }], [{ orderId: 1, received: 120 }]);
    expect(rows[0]).toMatchObject({ status: "over", difference: -20 });
  });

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

  it("rejects non-integer amounts", () => {
    expect(() => reconcile([{ orderId: 1, expected: 10.5 }], [])).toThrow(/integer/);
  });
});
