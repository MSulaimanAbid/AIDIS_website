/**
 * @file The pixel grid for the Contact page's envelope illustration, as SVG paths.
 *
 * What it does: an open pixel envelope with a letter in it, drawn on a 44 × 36 pixel grid. It is
 * three stacked layers so the letter can slide between the back and the front pocket: the back
 * (open flap and inner panel), the letter, and the front pocket with its seal. Each layer is a
 * list of filled cells; every cell on the edge of its shape gets the outline colour, so the
 * drawing keeps the site's 1px black pixel outline at any size.
 *
 * Why it exists: the shapes are described by simple rules instead of hand-drawn pixel lists,
 * and the paths are computed once when the module loads. ContactArt.tsx draws them.
 */
/** Grid width and height in pixels (the SVG viewBox size). */
export const ENV_W = 44;
export const ENV_H = 36;
/** Outline colour for the edge cells of every layer. */
const ENV_OUTLINE = "#0b0614";

/** Filled cells keyed "x,y", each mapped to its colour. */
type Cells = Map<string, string>;

/**
 * Builds one layer's cells from a drawing rule and outlines it.
 *
 * Input: `test`, called for every grid cell; returns a colour to fill it, or null to leave it empty.
 * Output: the filled cells, with every edge cell recoloured to the outline colour.
 *
 * Why: lets each layer be described as a shape rule while the outline is added automatically.
 */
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

/**
 * One SVG path per colour, each row merged into runs.
 *
 * Input: `cells`, a layer's filled cells.
 * Output: a list of `{ fill, d }`, one SVG path string per colour.
 *
 * Why: neighbouring same-colour cells in a row become one rectangle, which keeps the SVG small.
 */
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
      // Extend the run while the next cell has the same colour.
      let run = 1;
      while (cells.get(`${x + run},${y}`) === fill) run++;
      const list = byFill.get(fill) ?? [];
      // A rectangle `run` cells wide and one cell tall.
      list.push(`M${x} ${y}h${run}v1h-${run}z`);
      byFill.set(fill, list);
      x += run;
    }
  }
  return [...byFill].map(([fill, parts]) => ({ fill, d: parts.join("") }));
}

/** The envelope body's box on the grid (x1 and y1 are exclusive). */
const BODY = { x0: 2, x1: 42, y0: 16, y1: 36 } as const;
/** The body's centre column, where the flap's apex and the V's point sit. */
const MID = (BODY.x0 + BODY.x1 - 1) / 2;

/** Back: the open flap (a stepped triangle above the body) and the inner panel. */
export const envBack = cellPaths(
  cellsFrom((x, y) => {
    if (x < BODY.x0 || x >= BODY.x1) return null;
    if (y >= BODY.y0 && y < BODY.y1) return "#6b35a8";
    // Flap: apex at y 1, widening about two pixels per row on each side.
    if (y >= 1 && y < BODY.y0 && Math.abs(x - MID) <= (y - 1) * 1.75 + 1) return "#b99aff";
    return null;
  }),
);

/** The letter: cream paper with three lines of "text" and a short signature line. */
export const envLetter = cellPaths(
  cellsFrom((x, y) => {
    // The paper's box; it starts above the body so it shows out of the pocket.
    if (x < 9 || x >= 35 || y < 9 || y >= 34) return null;
    // Rows of lavender "text" of different lengths.
    const line =
      (y === 14 && x >= 12 && x < 32) ||
      (y === 17 && x >= 12 && x < 29) ||
      (y === 20 && x >= 12 && x < 31) ||
      (y === 23 && x >= 12 && x < 22);
    if (line) return "#b99aff";
    // A short purple line above the text lines; everything else is cream paper.
    if (y === 12 && x >= 12 && x < 17) return "#6b35a8";
    return "#f5eedc";
  }),
);

/**
 * Front pocket: the body with a V cut into its top (the two side folds meeting in the middle),
 * two fold lines from the bottom corners, and a purple seal at the point of the V.
 */
export const envFront = cellPaths(
  cellsFrom((x, y) => {
    if (x < BODY.x0 || x >= BODY.x1 || y >= BODY.y1) return null;
    // Distance from the nearer side edge; the pocket's top dips lower toward the middle (the V).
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
