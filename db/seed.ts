/**
 * @file Development seed data for a local database.
 *
 * What it does: inserts (or refreshes) two staff identities used by the
 * development-only sign-in.
 *
 * Why it exists: gives developers a working inbox login without Clerk. No
 * inquiries are seeded — submit test inquiries through the form, clearly
 * labelled as tests. db/cli.ts refuses to run this against a non-local database.
 */
import type { Pool } from "pg";

/**
 * Deterministic development fixtures: two invited staff identities for the dev-only sign-in.
 * No inquiries are seeded — submit test inquiries through the form, clearly labelled as tests.
 */
export const devStaff = [
  { idpSubject: "dev:owner", role: "owner", displayName: "Dev Owner" },
  { idpSubject: "dev:member", role: "member", displayName: "Dev Member" },
] as const;

/**
 * Writes the development staff rows.
 *
 * Input: `pool`, a pg connection pool for the local database.
 * Output: a promise that resolves once both rows exist and are active.
 *
 * Why: an upsert makes the seed safe to run again; it resets role, name and
 * active flag to the fixture values instead of failing on duplicates.
 */
export async function seedDevelopment(pool: Pool) {
  for (const s of devStaff) {
    await pool.query(
      `INSERT INTO staff (idp_subject, role, display_name, active)
       VALUES ($1, $2, $3, true)
       ON CONFLICT (idp_subject) DO UPDATE SET role = EXCLUDED.role, display_name = EXCLUDED.display_name, active = true`,
      [s.idpSubject, s.role, s.displayName],
    );
  }
}
