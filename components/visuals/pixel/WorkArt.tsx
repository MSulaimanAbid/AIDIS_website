/**
 * @file The Work page's hero pixel illustration: the project library.
 *
 * What it does: draws a "Project library" window with folders and project tiles, plus
 * retail chart, automation and status windows, in a desktop and a phone composition.
 *
 * Why it exists: gives the Work page a picture of a collection of projects. The status panel
 * shows "Prototype" and "Fictional data" on and "Live accounts" off.
 */
import { Canvas, PWin, Bars, Folder, type Vars } from "./primitives";

/** Folder names in the library's sidebar. */
const libraryFolders = ["AI apps", "Custom", "Retail", "Dashboards", "Automation"] as const;
/** Project tiles in the library's main area. */
const libraryTiles = ["AI app", "Custom", "Retail", "Dashboard"] as const;

/**
 * The library window's content: a folder sidebar and a grid of project tiles.
 *
 * Input: `folders` and `tiles`, the names to show (phones pass fewer).
 * Output: a <div> with the sidebar list and tiles with progress bars.
 */
function LibraryBody({ folders, tiles }: { folders: readonly string[]; tiles: readonly string[] }) {
  return (
    <div className="px-lib">
      <ul className="px-lib-side">
        {folders.map((f, i) => (
          // The third folder ("Retail") is shown as the selected one.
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

/**
 * The status window's content: labelled indicator lights.
 *
 * Input: `compact`, true on phones (drops the "Live accounts" row).
 * Output: a list; `data-on` marks a lit indicator.
 */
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
 *
 * Input: none.
 * Output: both canvases; CSS shows the desktop or phone one depending on screen width.
 */
export function WorkArt() {
  return (
    <>
      <Canvas
        // Desktop and tablet composition.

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
      <Canvas
        // Phone composition: the library on top, chart and status below.
        variant="mob"
        w={25.5}
        h={24}
        padX={2.75}
        motion="work"
        bits={[[12.75, 15.25, 1.4]]}
      >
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
