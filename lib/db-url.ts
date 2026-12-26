/**
 * @file Adjusts PostgreSQL connection strings so TLS is fully verified.
 *
 * Why it exists: used by both the app's pool and the db CLI so every hosted
 * connection checks the server certificate and host name.
 */

/**
 * Upgrades a connection string's sslmode to verify-full.
 *
 * Input: `connectionString`, a postgres:// URL.
 * Output: the same URL with `sslmode=prefer|require|verify-ca` replaced by
 * `sslmode=verify-full`; URLs without those values are returned unchanged.
 *
 * Why: pg currently treats sslmode=require as verify-full (certificate and
 * hostname checked) but will switch to libpq's weaker meaning in its next major
 * version. Ask for verify-full explicitly so hosted connections (Neon) keep
 * full verification.
 */
export function withVerifiedTls(connectionString: string): string {
  return connectionString.replace(
    /([?&])sslmode=(prefer|require|verify-ca)\b/,
    "$1sslmode=verify-full",
  );
}
