/**
 * @file Wrapper that starts Vitest with a normalised working directory.
 *
 * What it does: upper-cases a lowercase Windows drive letter in the working
 * directory, then runs Vitest's own bin file with the same arguments and exits
 * with its exit code.
 *
 * Why it exists: on Windows, a lowercase drive letter (e:\ instead of E:\ —
 * e.g. from a VS Code workspace path) makes Vitest load two copies of itself
 * and every test file fails with "failed to find the current suite".
 */
import { spawnSync } from "node:child_process";
import path from "node:path";

// Only Windows paths have drive letters; elsewhere use the directory as is.
const cwd =
  process.platform === "win32"
    ? process.cwd().replace(/^[a-z]:/, (drive) => drive.toUpperCase())
    : process.cwd();
// The bin file isn't in the package's exports map, so point at it directly.
const vitestBin = path.join(cwd, "node_modules", "vitest", "vitest.mjs");
// Run Vitest in a child Node process with the fixed directory, sharing this terminal.
const result = spawnSync(process.execPath, [vitestBin, ...process.argv.slice(2)], {
  cwd,
  stdio: "inherit",
});
// Pass Vitest's exit code on (1 if it could not start), so CI sees failures.
process.exit(result.status ?? 1);
