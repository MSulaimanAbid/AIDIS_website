/*
 * Starts Vitest with a normalised working directory. On Windows, a lowercase drive letter
 * (e:\ instead of E:\ — e.g. from a VS Code workspace path) makes Vitest load two copies of itself
 * and every test file fails with "failed to find the current suite".
 */
import { spawnSync } from "node:child_process";
import path from "node:path";

const cwd =
  process.platform === "win32"
    ? process.cwd().replace(/^[a-z]:/, (drive) => drive.toUpperCase())
    : process.cwd();
// The bin file isn't in the package's exports map, so point at it directly.
const vitestBin = path.join(cwd, "node_modules", "vitest", "vitest.mjs");
const result = spawnSync(process.execPath, [vitestBin, ...process.argv.slice(2)], {
  cwd,
  stdio: "inherit",
});
process.exit(result.status ?? 1);
