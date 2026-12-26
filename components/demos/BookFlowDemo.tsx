/**
 * @file The interactive BookFlow order intake demo.
 *
 * What it does: lists sample book orders; submitting one adds it to a simulated print queue,
 * blocks a repeat submission as a duplicate, and pauses an order with no cover until a sample
 * cover is added. A log records each step.
 *
 * Why it exists: it lets visitors try the idea behind the BookFlow project with fictional data.
 * The rules live in lib/demos/bookflow; this file is only the UI. Runs fully in the browser.
 */
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { StatusLabel } from "@/components/ui/StatusLabel";
import { cn } from "@/lib/cn";
import {
  addCover,
  describeLog,
  emptyIntake,
  sampleBookOrders,
  submitOrder,
  type IntakeState,
} from "@/lib/demos/bookflow";
import { DemoFrame, rowInset, rowsBleed } from "./DemoFrame";

/**
 * Renders the BookFlow intake demo.
 *
 * Input: none (uses the built-in sample orders).
 * Output: a DemoFrame with the sample orders, a live status line, the print queue and the log.
 *
 * Why: shows duplicate blocking and the missing-cover pause in a way visitors can click through.
 */
export function BookFlowDemo() {
  // Whole demo state (queue entries and log), updated only through the pure helpers.
  const [state, setState] = useState<IntakeState>(emptyIntake);
  // The newest log entry drives the status line that screen readers announce.
  const latest = state.log.at(-1);

  return (
    <DemoFrame
      demo="bookflow"
      titleId="bookflow-demo-title"
      title="BookFlow order intake"
      description="Submit the same order twice to see how a duplicate is blocked. Try the order with a missing cover to pause it before simulated printing."
    >
      <h3 className="text-label font-medium text-ink">Incoming sample orders</h3>
      <ul className={cn(rowsBleed, "mt-3 border-t border-line")}>
        {sampleBookOrders.map((order) => (
          <li
            key={order.ref}
            className={cn(
              rowInset,
              "flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-line py-4",
            )}
          >
            <div className="min-w-0">
              <p className="text-ink">
                <span className="font-mono text-small text-muted">{order.ref}</span>
                <span className="ml-3 font-medium">{order.title}</span>
              </p>
              <p className="mt-1 text-small text-muted">
                <span className="font-mono">{order.copies}</span> copies · Interior file attached ·{" "}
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
        className="mt-6 min-h-6 text-label font-medium text-ink"
      >
        {latest ? describeLog(latest) : "No orders submitted yet."}
      </div>

      <h3 className="mt-8 text-label font-medium text-ink">Print queue (simulated)</h3>
      {state.entries.length === 0 ? (
        <p className="mt-2 text-small text-muted">Empty — submit an order above.</p>
      ) : (
        <ul className={cn(rowsBleed, "mt-3 border-t border-line")}>
          {state.entries.map(({ order, state: s }) => (
            <li
              key={order.ref}
              className={cn(
                rowInset,
                "flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line py-3",
                // The order that needs a person (a missing cover) carries the marker bar.
                s !== "queued-for-printing" && "marker-y",
              )}
            >
              <span className="min-w-0 text-ink">
                <span className="font-mono text-small text-muted">{order.ref}</span>
                <span className="ml-3 font-medium">{order.title}</span>
              </span>
              <span className="flex flex-wrap items-center gap-x-4 gap-y-2">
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
          <h3 className="mt-8 text-label font-medium text-ink">Intake log</h3>
          <ol className={cn(rowsBleed, "mt-3 border-t border-line text-small text-muted")}>
            {state.log.map((entry, i) => (
              <li
                key={i}
                className={cn(
                  rowInset,
                  "grid grid-cols-[2rem_minmax(0,1fr)] gap-x-2 border-b border-line py-2",
                  // A blocked duplicate is the log entry that needs a look.
                  entry.kind === "duplicate-blocked" && "marker-y text-ink",
                )}
              >
                <span
                  // Two-digit step number; decorative, the list order already says it.
                  aria-hidden="true"
                  className="font-mono text-meta leading-5 text-faint"
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span>{describeLog(entry)}</span>
              </li>
            ))}
          </ol>
          <Button variant="secondary" className="mt-6" onClick={() => setState(emptyIntake)}>
            Reset example
          </Button>
        </>
      )}
    </DemoFrame>
  );
}
