/**
 * @file The short privacy note shown beside the inquiry form's send button.
 *
 * Why it exists: visitors should know how their details are used before they send them, and
 * the form points screen readers at this note through its id.
 */
import { TextLink } from "@/components/ui/Button";

/**
 * Renders the privacy note.
 *
 * Input: none.
 * Output: a paragraph with id "form-privacy-note" and a link to /privacy.
 *
 * Why: sits beside the send button and is referenced by the form
 * (aria-describedby="form-privacy-note"), so render it once per page; a second copy would
 * duplicate the id. The "don't send passwords…" advice lives in the message field's hint.
 */
export function PrivacyNote() {
  return (
    <p id="form-privacy-note" className="text-small text-muted">
      <span className="pixel text-pixel text-ink">We reply by email.</span> We use your details only
      to reply about your project. Read our <TextLink href="/privacy">privacy information</TextLink>
      .
    </p>
  );
}
