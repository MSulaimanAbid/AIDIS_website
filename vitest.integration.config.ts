/**
 * @file Vitest configuration for the integration tests (tests/integration).
 *
 * Why it exists: these tests need a real PostgreSQL database and must run one
 * file at a time, so they get their own config separate from the unit tests.
 */
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Runs against a real PostgreSQL test database (TEST_DATABASE_URL, default aidis_test on the
// docker-compose server). The global setup creates, migrates and resets it.
export default defineConfig({
  // Separate cache from the unit config; a shared cache caused "failed to find the current suite".
  cacheDir: "node_modules/.vite/integration",
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./", import.meta.url)),
      // Stub `server-only` so server modules load outside React Server Components.
      "server-only": fileURLToPath(new URL("./tests/support/empty.ts", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["tests/integration/**/*.test.ts"],
    globalSetup: ["tests/integration/global-setup.ts"],
    // Files share one database, so run them one after another.
    fileParallelism: false,
    // Database round-trips are slower than unit tests.
    testTimeout: 20_000,
  },
});
