/**
 * @file Vitest configuration for the unit tests (tests/unit).
 *
 * Why it exists: sets the `@/` import alias used across the code and stubs out
 * `server-only` so server modules can be imported in plain Node tests.
 */
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      // Same "@/…" root alias as the app (points at the repo root).
      "@": fileURLToPath(new URL("./", import.meta.url)),
      // `server-only` throws outside a React Server environment; tests run server code directly.
      "server-only": fileURLToPath(new URL("./tests/support/empty.ts", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts"],
  },
});
