import { Pool } from "pg";
import { seedDevelopment } from "@/db/seed";

export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  "postgres://aidis:aidis_local_password@localhost:5432/aidis_test";

export function testPool() {
  return new Pool({ connectionString: TEST_DATABASE_URL, max: 10, connectionTimeoutMillis: 5_000 });
}

export async function resetDatabase(pool: Pool) {
  await pool.query(
    "TRUNCATE activity, outbox, inquiries, rate_limits, worker_heartbeats, staff RESTART IDENTITY CASCADE",
  );
  await seedDevelopment(pool);
  const { rows } = await pool.query<{ id: string; idp_subject: string }>(
    "SELECT id, idp_subject FROM staff",
  );
  const bySubject = Object.fromEntries(rows.map((r) => [r.idp_subject, r.id]));
  return { ownerId: bySubject["dev:owner"], memberId: bySubject["dev:member"] };
}

export const validPayload = {
  name: "Test Visitor",
  email: "visitor@example.com",
  company: "Example Test Co",
  service: "automation",
  message: "TEST inquiry — we want to automate order confirmation checks.",
};
