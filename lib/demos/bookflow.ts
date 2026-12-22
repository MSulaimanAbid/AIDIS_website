/*
 * BookFlow (company profile): fictional print-on-demand order intake.
 * - Submitting an order reference that was already received is blocked as a duplicate.
 * - An order without a cover file is paused before simulated printing.
 * - Adding the cover to a paused order releases it to simulated printing.
 * Pure state transitions; the UI keeps the state in the browser only.
 */

export type BookOrder = {
  ref: string;
  title: string;
  copies: number;
  hasCover: boolean;
};

export type OrderState = "queued-for-printing" | "paused-missing-cover";

export type IntakeEntry = { order: BookOrder; state: OrderState };

export type IntakeLog =
  | { kind: "accepted"; ref: string }
  | { kind: "paused"; ref: string }
  | { kind: "duplicate-blocked"; ref: string }
  | { kind: "resumed"; ref: string };

export type IntakeState = { entries: IntakeEntry[]; log: IntakeLog[] };

export const emptyIntake: IntakeState = { entries: [], log: [] };

export const sampleBookOrders: readonly BookOrder[] = [
  { ref: "BF-2041", title: "Monsoon Kitchen", copies: 25, hasCover: true },
  { ref: "BF-2042", title: "Notes on Small Trade", copies: 10, hasCover: false },
  { ref: "BF-2043", title: "A Year of Gardens", copies: 40, hasCover: true },
];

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

export function addCover(state: IntakeState, ref: string): IntakeState {
  const entry = state.entries.find((e) => e.order.ref === ref);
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
