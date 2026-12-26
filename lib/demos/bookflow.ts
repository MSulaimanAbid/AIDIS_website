/**
 * @file Logic for the BookFlow demo (company profile): fictional print-on-demand order intake.
 *
 * - Submitting an order reference that was already received is blocked as a duplicate.
 * - An order without a cover file is paused before simulated printing.
 * - Adding the cover to a paused order releases it to simulated printing.
 *
 * Why it exists: pure state transitions, kept apart from the UI so they can be
 * unit-tested; the UI keeps the state in the browser only.
 */

/** One fictional book order. */
export type BookOrder = {
  ref: string;
  title: string;
  copies: number;
  hasCover: boolean;
};

/** Where an accepted order stands. */
export type OrderState = "queued-for-printing" | "paused-missing-cover";

/** An order that was received, with its state. */
export type IntakeEntry = { order: BookOrder; state: OrderState };

/** One line of the activity log shown under the demo. */
export type IntakeLog =
  | { kind: "accepted"; ref: string }
  | { kind: "paused"; ref: string }
  | { kind: "duplicate-blocked"; ref: string }
  | { kind: "resumed"; ref: string };

/** The whole demo state: received orders and the log. */
export type IntakeState = { entries: IntakeEntry[]; log: IntakeLog[] };

/** Starting state: nothing received yet. */
export const emptyIntake: IntakeState = { entries: [], log: [] };

/** The fictional orders the visitor can submit (one has no cover). */
export const sampleBookOrders: readonly BookOrder[] = [
  { ref: "BF-2041", title: "Monsoon Kitchen", copies: 25, hasCover: true },
  { ref: "BF-2042", title: "Notes on Small Trade", copies: 10, hasCover: false },
  { ref: "BF-2043", title: "A Year of Gardens", copies: 40, hasCover: true },
];

/**
 * Receives an order.
 *
 * Input: `state`, the current demo state; `order`, the order being submitted.
 * Output: a new state. A repeated reference only adds a "duplicate-blocked" log
 * line; otherwise the order is added as queued (has cover) or paused (no cover).
 *
 * Why: shows how duplicate and incomplete orders are caught before printing.
 * The input state is never changed, which suits React state updates.
 */
export function submitOrder(state: IntakeState, order: BookOrder): IntakeState {
  if (state.entries.some((e) => e.order.ref === order.ref)) {
    return { ...state, log: [...state.log, { kind: "duplicate-blocked", ref: order.ref }] };
  }
  const entryState: OrderState = order.hasCover ? "queued-for-printing" : "paused-missing-cover";
  return {
    entries: [...state.entries, { order, state: entryState }],
    log: [...state.log, { kind: order.hasCover ? "accepted" : "paused", ref: order.ref }],
  };
}

/**
 * Adds the missing cover to a paused order.
 *
 * Input: `state`; `ref`, the order reference.
 * Output: a new state with that order queued for printing and a "resumed" log
 * line, or the same state if the order is not found or not paused.
 *
 * Why: completes the paused-order story in the demo.
 */
export function addCover(state: IntakeState, ref: string): IntakeState {
  const entry = state.entries.find((e) => e.order.ref === ref);
  // Only paused orders can be resumed; anything else is a no-op.
  if (!entry || entry.state !== "paused-missing-cover") return state;
  return {
    entries: state.entries.map((e) =>
      e.order.ref === ref
        ? { order: { ...e.order, hasCover: true }, state: "queued-for-printing" }
        : e,
    ),
    log: [...state.log, { kind: "resumed", ref }],
  };
}

/**
 * Turns a log entry into a sentence for visitors.
 *
 * Input: `entry`, one IntakeLog item. Output: a plain-English description.
 * Why: the demo explains each outcome in words, not codes.
 */
export function describeLog(entry: IntakeLog): string {
  switch (entry.kind) {
    case "accepted":
      return `${entry.ref} accepted and queued for simulated printing.`;
    case "paused":
      return `${entry.ref} paused: the cover file is missing. Nothing was sent to print.`;
    case "duplicate-blocked":
      return `${entry.ref} blocked: this order reference was already received, so it was not added again.`;
    case "resumed":
      return `${entry.ref} cover added. The order is now queued for simulated printing.`;
  }
}
