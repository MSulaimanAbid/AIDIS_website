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
      "server-only": fileURLToPath(new URL("./tests/support/empty.ts", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["tests/integration/**/*.test.ts"],
    globalSetup: ["tests/integration/global-setup.ts"],
    fileParallelism: false,
    testTimeout: 20_000,
  },
});
