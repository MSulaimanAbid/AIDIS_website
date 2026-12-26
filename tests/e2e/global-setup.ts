/**
 * @file Playwright global setup for the end-to-end tests.
 *
 * What it does: prepares the e2e test database once, before any test runs,
 * and resets it to a clean state.
 *
 * Why it exists: tests that send briefs and count stored rows need an empty,
 * known database so leftovers from an earlier run cannot change the results.
 */
import { prepareTestDatabase } from "../support/test-database";
import { E2E_DATABASE_URL } from "../../playwright.config";

/**
 * Prepares and resets the e2e database.
 *
 * Input: none (Playwright calls it once per run).
 * Output: a promise that resolves when the database is ready.
 *
 * Why: every test run must start from the same clean data.
 */
export default async function setup() {
  await prepareTestDatabase(E2E_DATABASE_URL, { reset: true });
}
