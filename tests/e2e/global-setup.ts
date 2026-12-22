import { prepareTestDatabase } from "../support/test-database";
import { E2E_DATABASE_URL } from "../../playwright.config";

export default async function setup() {
  await prepareTestDatabase(E2E_DATABASE_URL, { reset: true });
}
