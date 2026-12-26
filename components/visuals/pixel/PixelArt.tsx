import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { site } from "@/lib/site";
import mark from "@/public/brand/aidis-mark-white.png";
import { pixelMark } from "./pixel-mark-data";

/*
 * Hero pixel illustrations (Dec 2026 hero brief). Each page has two compositions: one drawn for
 * desktop and tablet screens and one drawn for phones (below 768px), not a shrunk copy of it.
 *
 * Every composition is a fixed "canvas" measured in em (`--w` × `--h`), and the canvas font size
 * is the largest that fits the space the hero leaves for it (globals.css .px-canvas), capped at
 * 18px. So the whole drawing, text included, keeps its proportions, and the phone canvases are
 * designed at phone size: on a 390px phone they render at about 16px per em, close to 1:1.
 */

type Vars = CSSProperties & Record<`--${string}`, string | number>;

type Motion = "home" | "about" | "services" | "work" | "contact";

/**
 * A drawing canvas. Its contents move as one floating 3D object (`motion` picks the page's own
 * float, tilt and sway, globals.css), over a ground shadow that shrinks as it rises; `bits` are
 * loose pixels around it, each drifting on its own path and beat.
 */
function Canvas({
  variant,
  w,
  h,
  max,
  motion,
  padX = 0,
  bits = [],
  label,
  className,
  children,
}: {
  variant: "desk" | "mob";
  w: number;
  h: number;
  /** Largest em size in rem (default 1.125rem on desktop, 1.5rem on phones). */
  max?: number;
  motion: Motion;
  /** Empty margin left and right of the drawing (em): makes it narrower on the screen. */
  padX?: number;
  /** Loose pixels: [left em, top em, delay s]. */
  bits?: readonly (readonly [number, number, number])[];
  /** Accessible name when the drawing is informative; decorative otherwise. */
  label?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn("px-canvas", variant === "desk" ? "px-desk" : "px-mob", className)}
      data-motion={motion}
      style={{ "--w": w, "--h": h, ...(max ? { "--max": `${max}rem` } : {}) } as Vars}
      {...(label ? { role: "group", "aria-label": label } : { "aria-hidden": true })}
    >
      <span aria-hidden="true" className="px-shadow" />
      <div className="px-tilt">
        <div className="px-body" style={padX ? { insetInline: `${padX}em` } : undefined}>
          {children}
        </div>
      </div>
      {bits.map(([x, y, d]) => (
        <span
          key={`${x}-${y}`}
          aria-hidden="true"
          className="px-bit"
          style={{ left: `${x}em`, top: `${y}em`, "--d": `${d}s` } as Vars}
        />
      ))}
    </div>
  );
}

/** A small retro window placed on the canvas (em units), floating on its own beat. */
function PWin({
  x,
  y,
  w,
  h,
  label,
  dark = false,
  delay = 0,
  className,
  children,
}: {
  x: number;
  y: number;
  w: number;
  h?: number;
  label: string;
  dark?: boolean;
  delay?: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn("pw px-float", dark && "pw-dark", className)}
      style={
        {
          left: `${x}em`,
          top: `${y}em`,
          width: `${w}em`,
          height: h ? `${h}em` : undefined,
          "--d": `${delay}s`,
        } as Vars
      }
    >
      <div className="pw-bar">
        <span className="pw-box" />
        <span className="pw-tab">{label}</span>
        <span className="pw-box pw-box-end" />
      </div>
      <div className="pw-body">{children}</div>
    </div>
  );
}

/** A bar chart; heights in %. */
function Bars({ values, className }: { values: readonly number[]; className?: string }) {
  return (
    <div className={cn("pw-bars", className)}>
      {values.map((v, i) => (
        <span key={i} style={{ height: `${v}%`, "--i": i } as Vars} />
      ))}
    </div>
  );
}

/** A dashed connector between two canvas points (em), drawn under the windows. */
function Wires({ lines }: { lines: readonly [number, number, number, number][] }) {
  return (
    <svg className="px-wires" viewBox="0 0 100 100" preserveAspectRatio="none">
      {lines.map(([x1, y1, x2, y2]) => (
        <path
          key={`${x1}-${y1}-${x2}-${y2}`}
          d={`M${x1} ${y1}H${(x1 + x2) / 2}V${y2}H${x2}`}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
}

function Folder({ x, y, delay = 0 }: { x: number; y: number; delay?: number }) {
  return (
    <span
      className="px-folder px-float"
      style={{ left: `${x}em`, top: `${y}em`, "--d": `${delay}s` } as Vars}
    />
  );
}

/* ---------------------------------------------------------------- Home: the pixel AIDIS mark */

/**
 * The client's pixel AIDIS mark (public/brand/aidis-mark-pixel.svg), unchanged in cream, over a
 * solid purple pixel shadow `depth` pixels deep (the site's offset shadow, built from the mark).
 */
function PixelMarkSvg({ depth }: { depth: number }) {
  const m = pixelMark;
  return (
    <svg
      className="px-mark"
      viewBox={`0 0 ${m.w + depth} ${m.h + depth}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {Array.from({ length: depth }, (_, i) => depth - i).map((k) => (
        <path key={k} d={m.d} fill="#6b35a8" transform={`translate(${k} ${k})`} />
      ))}
      <path d={m.d} fill="#f5eedc" />
    </svg>
  );
}

/**
 * The mark and its purple platform as one piece: they float together, the platform centred under
 * the mark at a fixed gap, both sized from the mark's height (`size`, em).
 */
function LogoStack({ size, depth }: { size: number; depth: number }) {
  return (
    <div className="px-logo-stack" style={{ "--L": size } as Vars}>
      <PixelMarkSvg depth={depth} />
      <span className="px-platform" />
    </div>
  );
}

/**
 * Homepage: the pixel AIDIS mark floating gently up and down over its ground shadow (no turning
 * or hover movement, client request). Desktop gives it room and four loose pixels; phones their
 * own size, a shallower shadow and three pixels.
 */
export function HomeArt() {
  return (
    <>
      {/* Desktop: sized by the space's height (mark and platform about 85% of it). */}
      <Canvas
        variant="desk"
        w={22}
        h={25}
        motion="home"
        className="px-home"
        bits={[
          [1, 4, 0],
          [20, 2.5, 1.3],
          [20.5, 14, 2.2],
          [2, 15, 3.1],
        ]}
      >
        <LogoStack size={19} depth={3} />
      </Canvas>
      {/* Phones: its own size (about 60% of the screen width), still the main focus. */}
      <Canvas
        variant="mob"
        w={14}
        h={15.5}
        motion="home"
        className="px-home"
        bits={[
          [0.5, 2, 0],
          [13, 9.5, 1.6],
          [12.5, 1, 2.6],
        ]}
      >
        <LogoStack size={12} depth={2} />
      </Canvas>
    </>
  );
}

/* ---------------------------------------------------------------- About: the studio card */

const facts = [
  { term: "Based in", detail: site.location },
  { term: "Works with", detail: "Startups, online retailers and growing businesses" },
  { term: "Starts with", detail: "A paid pilot on one workflow" },
] as const;

function Floppy({ x, y, rotate, delay }: { x: number; y: number; rotate: number; delay: number }) {
  return (
    <span
      className="px-floppy px-float"
      style={{ left: `${x}em`, top: `${y}em`, "--r": `${rotate}deg`, "--d": `${delay}s` } as Vars}
    >
      <span />
      <span />
    </span>
  );
}

function StudioLogo({ size }: { size: number }) {
  return (
    <span className="px-logo-box" style={{ width: `${size}em`, height: `${size}em` }}>
      <span className="relative block size-full">
        <Image src={mark} alt="" fill sizes="64px" className="object-contain" />
      </span>
    </span>
  );
}

/**
 * "About this studio" as a floating cream window: the supplied logo, the full name and three facts
 * from the company profile. Desktop: logo row over a two-column fact list. Phones: a narrower card
 * with each label above its fact, set larger so it stays readable.
 */
export function AboutArt() {
  return (
    <>
      <Canvas
        variant="desk"
        w={36}
        h={20}
        max={0.95}
        motion="about"
        label="About this studio"
        bits={[
          [35, 3, 0.4],
          [0.5, 14, 1.9],
          [12, 19.25, 2.8],
        ]}
      >
        <Floppy x={0} y={0} rotate={-6} delay={0.8} />
        <div
          className="pw px-float px-about"
          style={{ left: "1.75em", top: "1.25em", width: "32em" } as Vars}
        >
          <div className="pw-bar">
            <span className="pw-box" />
            <span className="pw-tab">About this studio</span>
            <span className="pw-box pw-box-end" />
          </div>
          <div className="px-about-body">
            <div className="px-about-head">
              <StudioLogo size={3.25} />
              <span>
                <span className="px-about-name">{site.name}</span>
                <span className="px-about-sub">{site.fullName}</span>
              </span>
            </div>
            <dl className="px-about-facts">
              {facts.map((f) => (
                <div key={f.term}>
                  <dt>{f.term}</dt>
                  <dd>{f.detail}</dd>
                </div>
              ))}
            </dl>
            <p className="px-about-foot">{site.tagline}</p>
          </div>
        </div>
        <Floppy x={32.5} y={15.75} rotate={6} delay={2} />
      </Canvas>
      <Canvas
        variant="mob"
        w={25}
        h={20.5}
        padX={2.625}
        motion="about"
        label="About this studio"
        bits={[[21.5, 0.5, 0.4]]}
      >
        <Floppy x={0} y={0} rotate={-6} delay={0.8} />
        <div
          className="pw px-float px-about px-about-mob"
          style={{ left: "0.75em", top: "1em", width: "18.5em" } as Vars}
        >
          <div className="pw-bar">
            <span className="pw-box" />
            <span className="pw-tab">About this studio</span>
            <span className="pw-box pw-box-end" />
          </div>
          <div className="px-about-body">
            <div className="px-about-head">
              <StudioLogo size={2.5} />
              <span>
                <span className="px-about-name">{site.name}</span>
                <span className="px-about-sub">{site.fullName}</span>
              </span>
            </div>
            <dl className="px-about-facts">
              {facts.map((f) => (
                <div key={f.term}>
                  <dt>{f.term}</dt>
                  <dd>{f.detail}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </Canvas>
    </>
  );
}

/* ---------------------------------------------------------------- Services: the workstation */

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
 */
export function ServicesArt() {
  return (
    <>
      <Canvas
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
      <Canvas variant="mob" w={25} h={24} padX={2.5} motion="services" bits={[[12, 16.75, 1.2]]}>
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

/* ---------------------------------------------------------------- Work: the project library */

const libraryFolders = ["AI apps", "Custom", "Retail", "Dashboards", "Automation"] as const;
const libraryTiles = ["AI app", "Custom", "Retail", "Dashboard"] as const;

function LibraryBody({ folders, tiles }: { folders: readonly string[]; tiles: readonly string[] }) {
  return (
    <div className="px-lib">
      <ul className="px-lib-side">
        {folders.map((f, i) => (
          <li key={f} data-active={i === 2 || undefined}>
            <span className="px-folder-sm" />
            {f}
          </li>
        ))}
      </ul>
      <div className="px-lib-grid">
        {tiles.map((t, i) => (
          <div key={t} className="px-lib-tile">
            <span className="px-lib-icon" />
            <span className="px-lib-name">{t}</span>
            <span className="px-progress" style={{ "--i": i } as Vars}>
              <span />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function StatusBody({ compact = false }: { compact?: boolean }) {
  return (
    <ul className="px-status">
      <li>
        Prototype <span data-on />
      </li>
      <li>
        Fictional data <span data-on />
      </li>
      {!compact && (
        <li>
          Live accounts <span />
        </li>
      )}
    </ul>
  );
}

/**
 * A floating project library: folders and project tiles in the main window, with a retail
 * analytics chart, an automation flow and a status panel around it. Phones keep the library (four
 * folders, two tiles, larger) and the chart and status panel under it.
 */
export function WorkArt() {
  return (
    <>
      <Canvas
        variant="desk"
        w={36}
        h={24}
        max={1}
        motion="work"
        bits={[
          [9.5, 21.5, 0.8],
          [26.5, 9.25, 2.1],
          [35.5, 21, 3],
        ]}
      >
        <Folder x={2} y={2.5} delay={0.5} />
        <Folder x={5} y={6.75} delay={1.7} />
        <PWin x={8.75} y={1.5} w={17.5} h={15.5} label="Project library" delay={0}>
          <LibraryBody folders={libraryFolders} tiles={libraryTiles} />
        </PWin>
        <PWin x={0.5} y={11.5} w={8.25} h={8} label="Retail" delay={1.2}>
          <Bars values={[40, 62, 50, 85, 72]} />
        </PWin>
        <PWin x={27} y={0.5} w={9} h={6.5} label="Automation" delay={0.7}>
          <div className="px-auto">
            <span className="px-auto-label">Flow · step</span>
            <span className="px-progress px-progress-lg">
              <span />
            </span>
            <span className="px-auto-keys">
              <span />
              <span />
              <span />
            </span>
          </div>
        </PWin>
        <PWin x={26.5} y={11.5} w={9.5} h={8} label="Status" delay={2}>
          <StatusBody />
        </PWin>
      </Canvas>
      <Canvas variant="mob" w={25.5} h={24} padX={2.75} motion="work" bits={[[12.75, 15.25, 1.4]]}>
        <PWin x={0.25} y={0.5} w={19.5} h={14.5} label="Project library" delay={0}>
          <LibraryBody folders={libraryFolders.slice(0, 4)} tiles={libraryTiles.slice(0, 2)} />
        </PWin>
        <PWin x={0.25} y={16.25} w={9.5} h={7} label="Retail analytics" delay={1.2}>
          <Bars values={[40, 62, 50, 85]} />
        </PWin>
        <PWin x={10.75} y={16.5} w={9} h={7.25} label="Status" delay={2}>
          <StatusBody compact />
        </PWin>
      </Canvas>
    </>
  );
}

/* ---------------------------------------------------------------- Contact: the message envelope */

/*
 * An open pixel envelope with a letter in it, drawn on a 44 × 36 pixel grid. It is three stacked
 * layers so the letter can slide between the back and the front pocket: the back (open flap and
 * inner panel), the letter, and the front pocket with its seal. Each layer is a list of filled
 * cells; every cell on the edge of its shape gets the outline colour, so the drawing keeps the
 * site's 1px black pixel outline at any size.
 */
const ENV_W = 44;
const ENV_H = 36;
const ENV_OUTLINE = "#0b0614";

type Cells = Map<string, string>;

function cellsFrom(test: (x: number, y: number) => string | null): Cells {
  const out: Cells = new Map();
  for (let y = 0; y < ENV_H; y++)
    for (let x = 0; x < ENV_W; x++) {
      const fill = test(x, y);
      if (fill) out.set(`${x},${y}`, fill);
    }
  // Outline: any cell with an empty 4-neighbour inside its own layer.
  const edged: Cells = new Map();
  for (const [key, fill] of out) {
    const [x, y] = key.split(",").map(Number);
    const edge = [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ].some(([a, b]) => !out.has(`${a},${b}`));
    edged.set(key, edge ? ENV_OUTLINE : fill);
  }
  return edged;
}

/** One SVG path per colour, each row merged into runs. */
function cellPaths(cells: Cells) {
  const byFill = new Map<string, string[]>();
  for (let y = 0; y < ENV_H; y++) {
    let x = 0;
    while (x < ENV_W) {
      const fill = cells.get(`${x},${y}`);
      if (!fill) {
        x++;
        continue;
      }
      let run = 1;
      while (cells.get(`${x + run},${y}`) === fill) run++;
      const list = byFill.get(fill) ?? [];
      list.push(`M${x} ${y}h${run}v1h-${run}z`);
      byFill.set(fill, list);
      x += run;
    }
  }
  return [...byFill].map(([fill, parts]) => ({ fill, d: parts.join("") }));
}

const BODY = { x0: 2, x1: 42, y0: 16, y1: 36 } as const;
const MID = (BODY.x0 + BODY.x1 - 1) / 2;

/** Back: the open flap (a stepped triangle above the body) and the inner panel. */
const envBack = cellPaths(
  cellsFrom((x, y) => {
    if (x < BODY.x0 || x >= BODY.x1) return null;
    if (y >= BODY.y0 && y < BODY.y1) return "#6b35a8";
    // Flap: apex at y 1, widening about two pixels per row on each side.
    if (y >= 1 && y < BODY.y0 && Math.abs(x - MID) <= (y - 1) * 1.75 + 1) return "#b99aff";
    return null;
  }),
);

/** The letter: cream paper with three lines of "text" and a short signature line. */
const envLetter = cellPaths(
  cellsFrom((x, y) => {
    if (x < 9 || x >= 35 || y < 9 || y >= 34) return null;
    const line =
      (y === 14 && x >= 12 && x < 32) ||
      (y === 17 && x >= 12 && x < 29) ||
      (y === 20 && x >= 12 && x < 31) ||
      (y === 23 && x >= 12 && x < 22);
    if (line) return "#b99aff";
    if (y === 12 && x >= 12 && x < 17) return "#6b35a8";
    return "#f5eedc";
  }),
);

/**
 * Front pocket: the body with a V cut into its top (the two side folds meeting in the middle),
 * two fold lines from the bottom corners, and a purple seal at the point of the V.
 */
const envFront = cellPaths(
  cellsFrom((x, y) => {
    if (x < BODY.x0 || x >= BODY.x1 || y >= BODY.y1) return null;
    const d = Math.min(x - BODY.x0, BODY.x1 - 1 - x);
    const top = BODY.y0 + Math.round(d * 0.55);
    if (y < top) return null;
    // Seal: an outlined purple block on the V's point, two cream pixels in its centre.
    if (x >= 18 && x <= 25 && y >= 26 && y <= 32) {
      if (x === 18 || x === 25 || y === 26 || y === 32) return ENV_OUTLINE;
      return (x === 21 || x === 22) && y === 29 ? "#f5eedc" : "#6b35a8";
    }
    // Bottom folds: from each bottom corner up toward the seal.
    const fold = Math.round(BODY.y1 - 2 - d * 0.32);
    if (y === fold && d > 1 && d < 15) return "#b99aff";
    return "#f5eedc";
  }),
);

function EnvelopeLayer({
  paths,
  solid,
  className,
}: {
  paths: readonly { fill: string; d: string }[];
  /** Paint every cell this colour (the shadow). */
  solid?: string;
  className?: string;
}) {
  return (
    <svg
      className={cn("px-env-layer", className)}
      viewBox={`0 0 ${ENV_W} ${ENV_H}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {paths.map((p) => (
        <path key={p.fill} d={p.d} fill={solid ?? p.fill} />
      ))}
    </svg>
  );
}

/** The envelope as one piece (`--E` = its width in em), over a solid purple pixel shadow. */
function Envelope({ size }: { size: number }) {
  return (
    <div className="px-env" style={{ "--E": size } as Vars}>
      <EnvelopeLayer paths={envBack} solid="#6b35a8" className="px-env-shadow" />
      <EnvelopeLayer paths={envBack} />
      <EnvelopeLayer paths={envLetter} className="px-env-letter" />
      <EnvelopeLayer paths={envFront} />
    </div>
  );
}

/**
 * Contact: an open pixel envelope floating in the middle of the screen, its letter rising out of
 * the pocket and settling back, like a message about to be sent. Desktop and phones draw the same
 * envelope at their own size, with their own loose pixels.
 */
export function ContactArt() {
  return (
    <>
      <Canvas
        variant="desk"
        w={30}
        h={25}
        motion="contact"
        bits={[
          [1, 5, 0],
          [28, 3, 1.3],
          [28.5, 17, 2.2],
          [0.5, 18.5, 3.1],
        ]}
      >
        <Envelope size={26} />
      </Canvas>
      <Canvas
        variant="mob"
        w={17}
        h={15}
        motion="contact"
        bits={[
          [0.25, 1.5, 0],
          [16, 10.5, 1.6],
          [15.5, 0.5, 2.6],
        ]}
      >
        <Envelope size={15.5} />
      </Canvas>
    </>
  );
}
