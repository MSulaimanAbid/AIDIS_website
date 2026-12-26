/**
 * @file The format of an inquiry's public reference ("AID-XXXX-XXXX").
 *
 * What it does: recognises a well-formed reference.
 *
 * Why it exists: the Thank-you page shows the reference from its address, and must only show
 * text in exactly this format. It matches lib/server/digest.ts newPublicRef(): "AID-", then two
 * groups of four characters from its 32-character alphabet (digits and capitals without I, L,
 * O, U). Kept free of server-only code so any page can use it.
 */

/** "AID-" and two groups of four characters from newPublicRef()'s alphabet. */
const REFERENCE = /^AID-[0-9ABCDEFGHJKMNPQRSTVWXYZ]{4}-[0-9ABCDEFGHJKMNPQRSTVWXYZ]{4}$/;

/**
 * Checks a reference's format.
 *
 * Input: `value`, any string (e.g. from the address bar).
 * Output: true only for a well-formed public reference.
 *
 * Why: keeps the Thank-you page from displaying arbitrary text from the URL.
 */
export function isPublicReference(value: string): boolean {
  return REFERENCE.test(value);
}
