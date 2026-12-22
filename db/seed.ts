import type { Pool } from "pg";

/**
 * Deterministic development fixtures: two invited staff identities for the dev-only sign-in.
 * No inquiries are seeded — submit test inquiries through the form, clearly labelled as tests.
 */
export const devStaff = [
  { idpSubject: "dev:owner", role: "owner", displayName: "Dev Owner" },
  { idpSubject: "dev:member", role: "member", displayName: "Dev Member" },
] as const;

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
