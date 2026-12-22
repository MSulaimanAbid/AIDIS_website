import type { Pool } from "pg";

/*
 * Staff management for the inbox. Clerk proves who someone is; this table decides whether they may
 * open the inbox and with which role. Identities are Clerk user IDs (user_…), copied from the Clerk
 * dashboard after the person has accepted their invitation.
 */

const ROLES = ["owner", "member"] as const;
type Role = (typeof ROLES)[number];

function clerkUserId(value: string | undefined): string {
  if (!value || !/^user_[A-Za-z0-9]+$/.test(value)) {
    throw new Error("expected a Clerk user ID such as user_2abc… (Clerk dashboard → Users)");
  }
  return value;
}

export async function staffCommand(pool: Pool, args: string[]): Promise<string> {
  const [action, ...rest] = args;
  switch (action) {
    case "add": {
      const [id, role, ...nameParts] = rest;
      const subject = clerkUserId(id);
      if (!ROLES.includes(role as Role)) throw new Error("role must be owner or member");
      const name = nameParts.join(" ").trim();
      if (name.length < 1 || name.length > 100) throw new Error("display name is 1–100 characters");
      await pool.query(
        `INSERT INTO staff (idp_subject, role, display_name) VALUES ($1, $2, $3)
         ON CONFLICT (idp_subject) DO UPDATE
           SET role = EXCLUDED.role, display_name = EXCLUDED.display_name, active = true`,
        [subject, role, name],
      );
      return `staff ${subject} is an active ${role}`;
    }
    case "deactivate": {
      const subject = clerkUserId(rest[0]);
      const { rowCount } = await pool.query(
        "UPDATE staff SET active = false WHERE idp_subject = $1",
        [subject],
      );
      if (!rowCount) throw new Error("no staff record for that Clerk user ID");
      return `staff ${subject} deactivated (history is kept)`;
    }
    case "list": {
      const { rows } = await pool.query<{
        idp_subject: string;
        role: string;
        display_name: string;
        active: boolean;
      }>("SELECT idp_subject, role, display_name, active FROM staff ORDER BY active DESC, role");
      return rows
        .map(
          (r) =>
            `${r.active ? "active  " : "inactive"}  ${r.role.padEnd(6)}  ${r.idp_subject}  ${r.display_name}`,
        )
        .join("\n");
    }
    default:
      throw new Error(
        'usage: npm run staff -- add <clerk_user_id> <owner|member> "<Display name>"\n' +
          "       npm run staff -- deactivate <clerk_user_id>\n" +
          "       npm run staff -- list",
      );
  }
}
