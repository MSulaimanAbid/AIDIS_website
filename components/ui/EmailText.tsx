/**
 * @file Displays an email address with a safe line-break point.
 *
 * Why it exists: long addresses overflow narrow columns on phones; breaking
 * before the "@" keeps them readable.
 */

/**
 * Renders an email address that wraps before the "@" instead of mid-word in narrow columns.
 *
 * Input: `email`, the address to show.
 * Output: the address with a `<wbr>` (optional break) before the "@", or the
 * plain text if it has no "@".
 *
 * Why: the browser only breaks there if it needs to, so wide screens are unaffected.
 */
export function EmailText({ email }: { email: string }) {
  const at = email.indexOf("@");
  if (at < 0) return <>{email}</>;
  return (
    <>
      {email.slice(0, at)}
      <wbr />
      {email.slice(at)}
    </>
  );
}
