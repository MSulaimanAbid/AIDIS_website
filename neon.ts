/**
 * @file Neon project configuration (read by the Neon CLI).
 *
 * What it does: declares which Neon services are used (Neon Auth is off; the
 * site uses Clerk) and a per-branch policy.
 *
 * Why it exists: new non-default database branches expire after 7 days so
 * short-lived preview/test branches do not pile up.
 */
import { defineConfig } from "@neon/config/v1";

export default defineConfig({
  // Declare your Neon services here
  auth: false,
  // Branch policy: per-branch tuning
  /**
   * Returns the settings for one Neon branch.
   *
   * Input: `branch`, info about the branch (whether it is the default branch and whether it exists yet).
   * Output: an override object: `{}` for none, or `{ ttl: "7d" }` for new branches.
   *
   * Why: only freshly created non-default branches get an expiry.
   */
  branch: (branch) => {
    if (branch.isDefault) {
      // Default branch: no overrides, uses project defaults
      return {};
    }
    if (!branch.exists) {
      // New non-default branches: auto-expire
      // Run `neon checkout <name>` to create a new branch with these settings
      return { ttl: "7d" };
    }
    // Existing branch: no changes
    return {};
  },
});
