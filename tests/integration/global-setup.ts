/**
 * @file Vitest global setup for the integration tests.
 *
 * What it does: runs once before any integration test file and makes sure the
 * test database exists and is migrated.
 *
 * Why it exists: every integration test talks to a real Postgres database, so
 * the schema must be ready first. Listed as `globalSetup` in
 * vitest.integration.config.ts.
 */
import { prepareTestDatabase } from "../support/test-database";
import { TEST_DATABASE_URL } from "./db-helpers";

/**
 * Prepares the integration test database.
 *
 * Input: none (uses TEST_DATABASE_URL from db-helpers).
 * Output: a promise that resolves when the database is created and migrated.
 *
 * Why: Vitest calls this default export once before the test run starts.
 */
export default async function setup() {
  await prepareTestDatabase(TEST_DATABASE_URL);
}
