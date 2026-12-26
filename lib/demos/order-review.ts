/**
 * @file Logic for the order-review demo: fictional COD (cash on delivery) order
 * reconciliation (roadmap §5.3). Runs only in the browser; never sent anywhere.
 *
 * Why it exists: compares what each order should have paid with what the
 * courier paid, as a pure, unit-tested function behind the demo UI.
 *
 * Rules:
 * - Join order records to courier payment records by order ID.
 * - Amounts are compared (as integers) only when an ID has exactly one order and one payment.
 * - A match needs both ID and amount agreement.
 * - A missing payment record stays UNVERIFIED — never a confirmed loss.
 * - Any ID repeated in either source goes to manual review.
 * Assumptions: all orders delivered and past settlement date; one currency; no fees; no returns.
 */

/** What the store expects to be paid for one order. */
export type OrderRecord = { orderId: number; expected: number };
/** What the courier says it paid for one order. */
export type PaymentRecord = { orderId: number; received: number };

/** Result for one order: short = paid less, over = paid more. */
export type ReviewStatus = "matched" | "short" | "over" | "missing-payment" | "duplicate";

/** One row of the review table. */
export type ReviewRow = {
  orderId: number;
  expected: number;
  /** null when there is no unique payment record to compare against. */
  received: number | null;
  status: ReviewStatus;
  /** expected − received, only for a unique ID match. */
  difference: number | null;
};

/** Totals shown above the review table. */
export type ReviewSummary = {
  orderCount: number;
  expectedTotal: number;
  receivedTotal: number;
  /** Net shortfall on orders whose IDs matched uniquely but whose amounts differ. */
  differenceOnMatchedIds: number;
  /** Expected value of orders with no payment record: unverified, not lost. */
  unverifiedTotal: number;
  matchedCount: number;
  exceptionCount: number;
};

/** Sample orders: ten at PKR 1,000 (IDs 1032–1041), plus 1042 and 1043. */
export const sampleOrders: readonly OrderRecord[] = [
  ...Array.from({ length: 10 }, (_, i) => ({ orderId: 1032 + i, expected: 1000 })),
  { orderId: 1042, expected: 4500 },
  { orderId: 1043, expected: 2000 },
];

/** Sample payments: the ten paid in full, 1042 paid 500 short, 1043 missing. */
export const samplePayments: readonly PaymentRecord[] = [
  ...Array.from({ length: 10 }, (_, i) => ({ orderId: 1032 + i, received: 1000 })),
  { orderId: 1042, received: 4000 },
  // Order 1043 deliberately has no payment record.
];

/**
 * Counts how often each numeric key appears.
 *
 * Input: `items`; `key`, a function that picks the key (an order ID).
 * Output: a Map from key to count.
 * Why: used to spot IDs that appear more than once.
 */
function countBy<T>(items: readonly T[], key: (t: T) => number) {
  const counts = new Map<number, number>();
  for (const item of items) counts.set(key(item), (counts.get(key(item)) ?? 0) + 1);
  return counts;
}

/**
 * Throws unless `n` is a safe integer.
 *
 * Input: `n`, an amount; `what`, a label for the error message.
 * Output: none.
 * Why: whole-rupee integers compare exactly, avoiding floating-point surprises.
 */
function assertInteger(n: number, what: string) {
  if (!Number.isSafeInteger(n)) throw new Error(`${what} must be an integer amount`);
}

/**
 * Reconciles orders against courier payments using the rules above.
 *
 * Input: `orders` and `payments` (amounts must be integers, or it throws).
 * Output: `rows`, one ReviewRow per order (in input order), and `summary`, the totals.
 *
 * Why: the core of the demo; it shows matches, shortfalls, overpayments,
 * unverified orders and duplicates without ever calling a missing payment a loss.
 */
export function reconcile(
  orders: readonly OrderRecord[],
  payments: readonly PaymentRecord[],
): { rows: ReviewRow[]; summary: ReviewSummary } {
  orders.forEach((o) => assertInteger(o.expected, `Order ${o.orderId} expected`));
  payments.forEach((p) => assertInteger(p.received, `Payment ${p.orderId} received`));

  const orderCounts = countBy(orders, (o) => o.orderId);
  const paymentCounts = countBy(payments, (p) => p.orderId);
  const paymentById = new Map(payments.map((p) => [p.orderId, p]));

  const rows: ReviewRow[] = orders.map((order) => {
    const nOrders = orderCounts.get(order.orderId) ?? 0;
    const nPayments = paymentCounts.get(order.orderId) ?? 0;

    // A repeated ID in either source cannot be matched safely: send to manual review.
    if (nOrders > 1 || nPayments > 1) {
      return {
        orderId: order.orderId,
        expected: order.expected,
        received: null,
        status: "duplicate",
        difference: null,
      };
    }
    // No payment record yet: unverified, not a confirmed loss.
    if (nPayments === 0) {
      return {
        orderId: order.orderId,
        expected: order.expected,
        received: null,
        status: "missing-payment",
        difference: null,
      };
    }
    // Exactly one order and one payment: compare the amounts.
    const received = paymentById.get(order.orderId)!.received;
    const difference = order.expected - received;
    const status: ReviewStatus = difference === 0 ? "matched" : difference > 0 ? "short" : "over";
    return { orderId: order.orderId, expected: order.expected, received, status, difference };
  });

  const summary: ReviewSummary = {
    orderCount: orders.length,
    expectedTotal: orders.reduce((s, o) => s + o.expected, 0),
    receivedTotal: payments.reduce((s, p) => s + p.received, 0),
    differenceOnMatchedIds: rows.reduce(
      (s, r) => (r.status === "short" || r.status === "over" ? s + (r.difference ?? 0) : s),
      0,
    ),
    unverifiedTotal: rows
      .filter((r) => r.status === "missing-payment")
      .reduce((s, r) => s + r.expected, 0),
    matchedCount: rows.filter((r) => r.status === "matched").length,
    exceptionCount: rows.filter((r) => r.status !== "matched").length,
  };

  return { rows, summary };
}

/**
 * Exceptions first (by order ID), then matches (by order ID).
 *
 * Input: `rows`, review rows. Output: a new, re-ordered array.
 * Why: the rows needing attention appear at the top of the table.
 */
export function exceptionsFirst(rows: readonly ReviewRow[]): ReviewRow[] {
  // Input: two rows. Output: a negative/positive number for sort(). Why: keeps each group in order-ID order.
  const byId = (a: ReviewRow, b: ReviewRow) => a.orderId - b.orderId;
  return [
    ...rows.filter((r) => r.status !== "matched").sort(byId),
    ...rows.filter((r) => r.status === "matched").sort(byId),
  ];
}
