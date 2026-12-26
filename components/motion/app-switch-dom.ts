/**
 * @file Plain DOM helpers for the app-switch page transition (no React).
 *
 * What it does: copies what is on screen into a window, keeps the copy's animations in step with
 * the real page, and works out the size and position of each window on the "AIDIS OS" desktop.
 *
 * Why it exists: keeps the DOM cloning and geometry maths out of AppSwitch.tsx so that file only
 * holds the React state and the timeline.
 */
/*
 * The app switch's page copies and window geometry (components/motion/AppSwitch.tsx): plain DOM
 * helpers, no React. Each window shows a copy of the real page: `snapshotViewport` clones what is
 * on screen and records its running animations, `mountSnapshot` puts a copy in a window and lines
 * its animations up with the originals; `measure` and `slot` place the windows on the desktop.
 */

/** Unscaled heights of a window's title and status bars (px). */
export const BAR = 44;
export const STATUS = 40;

/** A copy of the visible page: the container of cloned sections and their recorded animations. */
export type Snapshot = { host: HTMLElement; records: AnimRecord[] };
/** One running CSS animation found on the original page. */
export type AnimRecord = {
  // Value of the temporary `data-asw` attribute, used to find the same element in the copy.
  tag: string;
  name: string;
  /** The pseudo-element it runs on (e.g. "::before"), or null for the element itself. */
  pseudo: string | null;
  /** Its currentTime when the snapshot was taken (ms). */
  time: number;
  /** The running original, to line the frozen copy up with it later. */
  live: Animation;
};
/** A frozen copy's animation and the live one it was copied from. */
export type AnimPair = { copy: Animation; live: Animation };
/** Window sizes and positions for the current viewport (see measure()). */
export type Geometry = {
  /** Header height: the layer starts below it. */
  top: number;
  /** Width and height of the layer under the header (px). */
  w: number;
  h: number;
  /** Scale of the focused (centre) window. */
  k: number;
  /** Scale of the side windows (a little smaller than k). */
  kn: number;
  /** Vertical shift that centres the windows in the space between the menu bar and the dock. */
  dy: number;
  /** Horizontal gap between windows (px). */
  gap: number;
  /** Top of the "Switch to…" label above the centre window (px). */
  labelTop: number;
};

/**
 * Reads the site header's height.
 *
 * Input: none.
 * Output: the header height in px (64 if the header is not found).
 *
 * Why: the app-switch layer starts below the header, which stays visible throughout.
 */
export function headerHeight() {
  return document.querySelector<HTMLElement>("[data-site-header]")?.offsetHeight ?? 64;
}

/**
 * Clones the part of the page between `top` and the bottom of the viewport: each top-level section
 * (and the footer) that shows there, placed exactly where it is on screen. Running CSS animations
 * are recorded so the copies can resume at the same point.
 *
 * Input: `top`, the y position (px) where the copy starts (the header's bottom edge).
 * Output: a Snapshot with the cloned sections and their animation records.
 *
 * Why: the window must start as an exact picture of the screen so the shrink looks seamless.
 */
export function snapshotViewport(top: number): Snapshot {
  const host = document.createElement("div");
  host.className = "asw-snap";
  const records: AnimRecord[] = [];
  // Elements given a temporary data-asw tag; the tags are removed again at the end.
  const tagged: Element[] = [];
  const bottom = window.innerHeight;
  // Top-level page sections and the footer only (not nested sections, not the overlay itself).
  const blocks = Array.from(
    document.querySelectorAll<HTMLElement>("main section, body footer"),
  ).filter((el) => !el.closest(".asw") && !el.parentElement?.closest("main section, footer"));
  for (const el of blocks) {
    const r = el.getBoundingClientRect();
    // Skip blocks that are entirely off screen (or empty).
    if (r.bottom <= top || r.top >= bottom || r.height === 0) continue;
    for (const a of el.getAnimations({ subtree: true })) {
      if (!(a instanceof CSSAnimation) || !(a.effect instanceof KeyframeEffect)) continue;
      const target = a.effect.target;
      if (!target || a.currentTime == null) continue;
      // Tag the animated element before cloning so its copy can be found by the same tag.
      let tag = target.getAttribute("data-asw");
      if (!tag) {
        tag = String(tagged.length);
        target.setAttribute("data-asw", tag);
        tagged.push(target);
      }
      records.push({
        tag,
        name: a.animationName,
        pseudo: a.effect.pseudoElement,
        time: Number(a.currentTime),
        live: a,
      });
    }
    const copy = el.cloneNode(true) as HTMLElement;
    // Drop ids so the copy never duplicates ids of the real page.
    copy.removeAttribute("id");
    copy.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
    // Pin the copy at the same screen position, measured from the top of the layer.
    Object.assign(copy.style, {
      position: "absolute",
      left: `${r.left}px`,
      top: `${r.top - top}px`,
      width: `${r.width}px`,
      height: `${r.height}px`,
      margin: "0",
      boxSizing: "border-box",
    });
    host.appendChild(copy);
  }
  // Clean the temporary tags off the real page (the copies keep theirs until mounted).
  tagged.forEach((t) => t.removeAttribute("data-asw"));
  return { host, records };
}

/**
 * Puts a snapshot into a window with its animations frozen exactly where the originals were: a
 * still copy costs one paint, where moving ones would repaint the window on every frame.
 *
 * Input: `slot`, the window's content element; the Snapshot to show.
 * Output: pairs of (copy animation, original animation), so callers can sync or play them later.
 *
 * Why: CSS animations restart from zero in a fresh clone; pausing them at the recorded time
 * makes the copy match the screen.
 */
export function mountSnapshot(slot: HTMLElement, { host, records }: Snapshot): AnimPair[] {
  slot.replaceChildren(host);
  const pairs: AnimPair[] = [];
  for (const rec of records) {
    const el = host.querySelector(`[data-asw="${rec.tag}"]`);
    // Find the copy's animation with the same name on the same (pseudo-)element.
    const anim = el
      ?.getAnimations()
      .find(
        (a) =>
          a instanceof CSSAnimation &&
          a.animationName === rec.name &&
          ((a.effect as KeyframeEffect | null)?.pseudoElement ?? null) === rec.pseudo,
      );
    if (!anim) continue;
    anim.pause();
    anim.currentTime = rec.time;
    pairs.push({ copy: anim, live: rec.live });
  }
  // Animations the originals did not have yet (none expected) stay still too.
  host.getAnimations({ subtree: true }).forEach((a) => a.playState === "running" && a.pause());
  host.querySelectorAll("[data-asw]").forEach((n) => n.removeAttribute("data-asw"));
  return pairs;
}

/**
 * Shows the live page under the overlay again (it is hidden while fully covered).
 * Input: none. Output: nothing.
 */
export function uncover() {
  delete document.documentElement.dataset.appSwitchCover;
}

/**
 * Window sizes for the current viewport (the layer under the header).
 *
 * Input: none (reads the viewport and header sizes).
 * Output: the Geometry used to place every window.
 *
 * Why: the windows must fit between the desktop's menu bar, label and dock at any screen size.
 */
export function measure(): Geometry {
  const top = headerHeight();
  const w = document.documentElement.clientWidth;
  const h = window.innerHeight - top;
  const phone = w < 768;
  // Heights (px) of the desktop's menu bar, the "Switch to…" label and the dock.
  const menu = 28;
  const label = phone ? 44 : 48;
  const dock = phone ? 64 : 84;
  // Space left for the windows.
  const band = h - menu - label - dock;
  // Scale so a whole window (page plus title and status bars) fits the band, capped per device.
  const k = Math.min(phone ? 0.74 : 0.6, band / (h + BAR + STATUS));
  const kn = k * 0.84;
  // Centre of the band, nudged because the title bar and status bar differ in height.
  const centre = menu + label + band / 2 + ((BAR - STATUS) * k) / 2;
  const dy = centre - h / 2;
  // Label sits 30px above the scaled window's title bar.
  const labelTop = centre - (k * h) / 2 - BAR * k - 30;
  return { top, w, h, k, kn, dy, gap: w * (phone ? 0.05 : 0.06), labelTop };
}

/**
 * The transform of a window `offset` places from the focused one.
 *
 * Input: `g`, the current Geometry; `offset`, how many places left (negative) or right
 * (positive) of the centre the window is.
 * Output: a CSS transform string.
 *
 * Why: lays the windows out in a row: the centre one at scale k, the others at kn with a gap.
 */
export function slot(g: Geometry, offset: number) {
  if (offset === 0) return `translate(0px, ${g.dy}px) scale(${g.k})`;
  // Distance from the centre to the first neighbour, then one side-window width plus gap each.
  const first = (g.k * g.w) / 2 + g.gap + (g.kn * g.w) / 2;
  const x = Math.sign(offset) * (first + (Math.abs(offset) - 1) * (g.kn * g.w + g.gap));
  return `translate(${x}px, ${g.dy}px) scale(${g.kn})`;
}
/** The transform of a window covering the whole layer (the real page size). */
export const FULL = "translate(0px, 0px) scale(1)";

/**
 * Checks the visitor's reduced-motion setting.
 * Input: none. Output: true when reduced motion is requested.
 */
export function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
