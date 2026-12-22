"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { StatusLabel } from "@/components/ui/StatusLabel";
import {
  addCover,
  describeLog,
  emptyIntake,
  sampleBookOrders,
  submitOrder,
  type IntakeState,
} from "@/lib/demos/bookflow";
import { DemoFrame } from "./DemoFrame";

export function BookFlowDemo() {
  const [state, setState] = useState<IntakeState>(emptyIntake);
  const latest = state.log.at(-1);

  return (
    <DemoFrame
      demo="bookflow"
      titleId="bookflow-demo-title"
      title="BookFlow order intake"
      description="Submit the same order twice to see how a duplicate is blocked. Try the order with a missing cover to pause it before simulated printing."
    >
      <h3 className="text-label font-semibold text-white">Incoming sample orders</h3>
      <ul className="mt-3 grid gap-3">
        {sampleBookOrders.map((order) => (
          <li
            key={order.ref}
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line p-4"
          >
            <div>
              <p className="font-semibold text-white">
                {order.ref} · {order.title}
              </p>
              <p className="text-sm leading-5 text-muted">
                {order.copies} copies · Interior file attached ·{" "}
                {order.hasCover ? "Cover file attached" : "Cover file missing"}
              </p>
            </div>
            <Button
              variant="secondary"
              onClick={() => setState((s) => submitOrder(s, order))}
              aria-label={`Submit order ${order.ref}`}
            >
              Submit
            </Button>
          </li>
        ))}
      </ul>

      <div
        role="status"
        aria-live="polite"
        className="mt-5 min-h-6 text-label font-medium text-white"
      >
        {latest ? describeLog(latest) : "No orders submitted yet."}
      </div>

      <h3 className="mt-6 text-label font-semibold text-white">Print queue (simulated)</h3>
      {state.entries.length === 0 ? (
        <p className="mt-2 text-sm leading-5 text-muted">Empty — submit an order above.</p>
      ) : (
        <ul className="mt-3 grid gap-2">
          {state.entries.map(({ order, state: s }) => (
            <li
              key={order.ref}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-lavender-50 p-3"
            >
              <span className="font-medium">
                {order.ref} · {order.title}
              </span>
              <span className="flex flex-wrap items-center gap-2">
                {s === "queued-for-printing" ? (
                  <StatusLabel tone="success">Queued for simulated printing</StatusLabel>
                ) : (
                  <>
                    <StatusLabel tone="warning">Paused: cover missing</StatusLabel>
                    <Button
                      variant="secondary"
                      onClick={() => setState((st) => addCover(st, order.ref))}
                      aria-label={`Add sample cover to ${order.ref}`}
                    >
                      Add sample cover
                    </Button>
                  </>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}

      {state.log.length > 0 && (
        <>
          <h3 className="mt-6 text-label font-semibold text-white">Intake log</h3>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm leading-5 text-muted">
            {state.log.map((entry, i) => (
              <li key={i}>{describeLog(entry)}</li>
            ))}
          </ol>
          <Button variant="secondary" className="mt-5" onClick={() => setState(emptyIntake)}>
            Reset example
          </Button>
        </>
      )}
    </DemoFrame>
  );
}
