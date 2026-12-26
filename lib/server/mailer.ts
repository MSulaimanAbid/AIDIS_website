/**
 * @file Email sending interface and the development mailer.
 *
 * What it does: defines what a mail message and a mailer look like, a typed
 * MailError, a console mailer that only logs, and a factory that picks the
 * mailer named in MAIL_PROVIDER.
 *
 * Why it exists: the notification worker depends only on the Mailer interface,
 * so a real provider can be added later without changing the worker.
 */
import "server-only";
import { logInfo } from "./log";

/** One email to send. */
export type MailMessage = {
  to: string;
  from: string;
  subject: string;
  text: string;
  /** Stable per outbox event; passed to providers that support deduplication. */
  idempotencyKey: string;
};

/**
 * Kind of failure: "transient" (try again later), "rejected" (the provider
 * refused this message) or "configuration" (setup is wrong).
 */
export type MailErrorCategory = "transient" | "rejected" | "configuration";

/** An email failure with a category the worker uses to decide whether to retry. */
export class MailError extends Error {
  /**
   * Input: `category`, the failure kind; `message`, a description (no personal data).
   * Output: the error object.
   */
  constructor(
    public readonly category: MailErrorCategory,
    message: string,
  ) {
    super(message);
  }
}

/** Anything that can send a MailMessage and return the provider's reference for it. */
export interface Mailer {
  send(message: MailMessage): Promise<{ providerRef: string }>;
}

/**
 * Development mailer: logs that a notification would be sent (recipient is the studio address and
 * the body contains no visitor personal data). Production must configure a real provider — the env
 * schema refuses MAIL_PROVIDER=console when APP_ENV=production.
 */
export const consoleMailer: Mailer = {
  /**
   * Input: `message`, the email. Output: `{ providerRef: "console:<key>" }`.
   * Why: logs recipient, subject and key only (never the body) and pretends it was sent.
   */
  async send(message) {
    logInfo("mail_console_send", {
      to: message.to,
      subject: message.subject,
      idempotencyKey: message.idempotencyKey,
    });
    return { providerRef: `console:${message.idempotencyKey}` };
  },
};

/**
 * Picks the mailer for a provider name.
 *
 * Input: `provider`, the MAIL_PROVIDER value.
 * Output: the matching Mailer. Throws a "configuration" MailError for unknown names.
 *
 * Why: one switch to extend when a real email provider is added.
 */
export function createMailer(provider: string): Mailer {
  switch (provider) {
    case "console":
      return consoleMailer;
    default:
      throw new MailError("configuration", `Unknown mail provider: ${provider}`);
  }
}
