/**
 * @file Unit tests for the contact page's pixel-art envelope data.
 *
 * What it does: checks the grid size, that each layer has the black outline,
 * and that no drawn cell falls outside the grid.
 *
 * Why it exists: the envelope (components/visuals/pixel/envelope-grid) is
 * hand-made path data, and a cell off the grid would be clipped or look broken.
 */
import { describe, expect, it } from "vitest";
import {
  ENV_H,
  ENV_W,
  envBack,
  envFront,
  envLetter,
} from "@/components/visuals/pixel/envelope-grid";

/**
 * Counts the pixel cells drawn by a layer.
 *
 * Input: `paths`, a layer's SVG paths (each `d` is made of "M x y h w" runs).
 * Output: the total number of cells, i.e. the sum of every `h` width.
 *
 * Why: a layer with very few cells would mean its data is empty or broken.
 */
const cells = (paths: readonly { d: string }[]) =>
  paths.reduce((n, p) => n + [...p.d.matchAll(/h(\d+)/g)].reduce((m, r) => m + Number(r[1]), 0), 0);

// Checks the back, letter and front layers of the envelope.
describe("contact envelope pixel grid", () => {
  // Proves the 44 x 36 size and that each layer has an outline and real content.
  it("draws three layers on a 44 × 36 grid, each with the black outline", () => {
    expect([ENV_W, ENV_H]).toEqual([44, 36]);
    for (const layer of [envBack, envLetter, envFront]) {
      expect(layer.some((p) => p.fill === "#0b0614")).toBe(true);
      expect(cells(layer)).toBeGreaterThan(100);
    }
  });

  // Proves each horizontal run ends within the width and starts above the bottom edge.
  it("keeps every cell inside the grid", () => {
    for (const layer of [envBack, envLetter, envFront])
      for (const { d } of layer)
        for (const [, x, y, w] of d.matchAll(/M(\d+) (\d+)h(\d+)/g)) {
          expect(Number(x) + Number(w)).toBeLessThanOrEqual(ENV_W);
          expect(Number(y)).toBeLessThan(ENV_H);
        }
  });
});
