import { TextLink } from "@/components/ui/Button";

/**
 * Sits beside the send button and is referenced by the form (aria-describedby="form-privacy-note"),
 * so render it once per page. The "don't send passwords…" advice lives in the message field's hint.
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
