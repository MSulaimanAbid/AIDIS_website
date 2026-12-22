import "server-only";
import { logInfo } from "./log";

export type MailMessage = {
  to: string;
  from: string;
  subject: string;
  text: string;
  /** Stable per outbox event; passed to providers that support deduplication. */
  idempotencyKey: string;
};

export type MailErrorCategory = "transient" | "rejected" | "configuration";

export class MailError extends Error {
  constructor(
    public readonly category: MailErrorCategory,
    message: string,
  ) {
    super(message);
  }
}

export interface Mailer {
  send(message: MailMessage): Promise<{ providerRef: string }>;
}

/**
 * Development mailer: logs that a notification would be sent (recipient is the studio address and
 * the body contains no visitor personal data). Production must configure a real provider — the env
 * schema refuses MAIL_PROVIDER=console when APP_ENV=production.
 */
export const consoleMailer: Mailer = {
  async send(message) {
    logInfo("mail_console_send", {
      to: message.to,
      subject: message.subject,
      idempotencyKey: message.idempotencyKey,
    });
    return { providerRef: `console:${message.idempotencyKey}` };
  },
};

export function createMailer(provider: string): Mailer {
  switch (provider) {
    case "console":
      return consoleMailer;
    default:
      throw new MailError("configuration", `Unknown mail provider: ${provider}`);
  }
}
