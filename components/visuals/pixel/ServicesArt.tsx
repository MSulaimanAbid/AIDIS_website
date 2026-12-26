/**
 * @file The Services page's hero pixel illustration: the workstation.
 *
 * What it does: draws small retro windows for a workflow, code, an AI assistant chat, a
 * dashboard and a website, joined by dashed wires, in a desktop and a phone composition.
 *
 * Why it exists: one picture that hints at every kind of service on the page.
 */
import { cn } from "@/lib/cn";
import { Canvas, PWin, Bars, Wires, type Vars } from "./primitives";

/**
 * The workflow window's content: a row of steps.
 *
 * Input: `compact`, true on phones (three unlabelled steps instead of four labelled ones).
 * Output: a <div> of step boxes; `--i` lets CSS animate them one after another.
 */
function WorkflowBody({ compact = false }: { compact?: boolean }) {
  const steps = compact ? ["", "", ""] : ["Order", "Check", "Notify", "Report"];
  return (
    <div className={cn("px-flow", compact && "px-flow-compact")}>
      {steps.map((s, i) => (
        <span key={i} style={{ "--i": i } as Vars}>
          {s}
        </span>
      ))}
    </div>
  );
}

/**
 * The code window's content: bars standing in for lines of code.
 *
 * Input: `lines`, each [indent in em, width in %, tone "l" or "c" (two bar colours in CSS)].
 * Output: a <div> of bars.
 */
function CodeBody({ lines }: { lines: readonly [number, number, "l" | "c"][] }) {
  return (
    <div className="px-code">
      {lines.map(([indent, width, tone], i) => (
        <span
          key={i}
          data-tone={tone}
          style={{ marginLeft: `${indent}em`, width: `${width}%`, "--i": i } as Vars}
        />
      ))}
    </div>
  );
}

/**
 * The AI assistant window's content: one question and one answer.
 *
 * Input: `compact`, true on phones (drops the input box).
 * Output: a <div> with the chat lines and, on desktop, a pretend input row.
 */
function ChatBody({ compact = false }: { compact?: boolean }) {
  return (
    <div className={cn("px-chat", compact && "px-chat-compact")}>
      <p className="px-chat-q">Which tasks can we automate?</p>
      <p className="px-chat-a">Order updates and weekly reports.</p>
      {!compact && (
        <div className="px-chat-input">
          <span />
          <span />
        </div>
      )}
    </div>
  );
}

/**
 * The website window's content: an address bar, a hero block and a row of three cards.
 *
 * Input: none. Output: a <div> of empty shapes styled in CSS.
 */
function WebBody() {
  return (
    <div className="px-web">
      <span className="px-web-url" />
      <span className="px-web-hero" />
      <span className="px-web-row">
        <span />
        <span />
        <span />
      </span>
    </div>
  );
}

/**
 * The five services as connected windows around an AI assistant: workflow (automation), code
 * (custom software), dashboard (analytics) and a website. Phones stack them in three rows with the
 * assistant in the middle, larger, and drop the step labels and the longer wires.
 *
 * Input: none.
 * Output: both canvases; CSS shows the desktop or phone one depending on screen width.
 */
export function ServicesArt() {
  return (
    <>
      <Canvas
        // Desktop and tablet composition.

        variant="desk"
        w={36}
        h={24}
        max={1}
        motion="services"
        bits={[
          [11.25, 1.5, 0.5],
          [24, 21.5, 1.8],
          [35.25, 11, 2.9],
        ]}
      >
        <Wires
          lines={[
            [29, 22, 33, 45],
            [29, 74, 33, 60],
            [71, 21, 67, 42],
            [69, 74, 67, 60],
          ]}
        />
        <PWin x={0.5} y={1.5} w={10} h={7.5} label="Workflow" delay={0.4}>
          <WorkflowBody />
        </PWin>
        <PWin x={1} y={14} w={9.5} h={7.5} label="Code.ts" dark delay={1.6}>
          <CodeBody
            lines={[
              [0, 55, "l"],
              [1, 70, "c"],
              [1, 45, "c"],
              [2, 60, "l"],
              [1, 35, "c"],
              [0, 25, "l"],
            ]}
          />
        </PWin>
        <PWin x={12} y={5} w={12} h={13} label="AI assistant" delay={0}>
          <ChatBody />
        </PWin>
        <PWin x={25.5} y={1} w={10} h={8} label="Dashboard" delay={1}>
          <Bars values={[45, 70, 55, 90, 65, 80]} />
        </PWin>
        <PWin x={25} y={13.5} w={10.5} h={8.5} label="Website" delay={2.2}>
          <WebBody />
        </PWin>
      </Canvas>
      <Canvas
        // Phone composition: three rows with the assistant in the middle.
        variant="mob"
        w={25}
        h={24}
        padX={2.5}
        motion="services"
        bits={[[12, 16.75, 1.2]]}
      >
        <Wires
          lines={[
            [25, 28, 50, 36],
            [75, 28, 50, 36],
            [25, 72, 50, 66],
            [75, 72, 50, 66],
          ]}
        />
        <PWin x={0.25} y={0.5} w={9.25} h={6} label="Workflow" delay={0.4}>
          <WorkflowBody compact />
        </PWin>
        <PWin x={10.5} y={0} w={9.25} h={6.5} label="Dashboard" delay={1}>
          <Bars values={[50, 80, 60, 95]} />
        </PWin>
        <PWin x={2} y={7.5} w={16} h={9} label="AI assistant" delay={0}>
          <ChatBody compact />
        </PWin>
        <PWin x={0.25} y={17.5} w={9.25} h={6} label="Code.ts" dark delay={1.6}>
          <CodeBody
            lines={[
              [0, 60, "l"],
              [1, 75, "c"],
              [1, 45, "c"],
              [0, 30, "l"],
            ]}
          />
        </PWin>
        <PWin x={10.5} y={18} w={9.25} h={5.75} label="Website" delay={2.2}>
          <WebBody />
        </PWin>
      </Canvas>
    </>
  );
}
