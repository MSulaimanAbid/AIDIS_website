/**
 * pg currently treats sslmode=require as verify-full (certificate and hostname checked) but will
 * switch to libpq's weaker meaning in its next major version. Ask for verify-full explicitly so
 * hosted connections (Neon) keep full verification.
 */
export function withVerifiedTls(connectionString: string): string {
  return connectionString.replace(
    /([?&])sslmode=(prefer|require|verify-ca)\b/,
    "$1sslmode=verify-full",
  );
}
