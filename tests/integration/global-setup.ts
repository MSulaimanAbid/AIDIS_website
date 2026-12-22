import { prepareTestDatabase } from "../support/test-database";
import { TEST_DATABASE_URL } from "./db-helpers";

export default async function setup() {
  await prepareTestDatabase(TEST_DATABASE_URL);
}
