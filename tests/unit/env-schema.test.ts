/**
 * @file Unit tests for the server environment check (parseServerEnv).
 *
 * What it does: feeds sample environments to lib/env-schema and checks the
 * defaults and the error messages.
 *
 * Why it exists: a bad deployment config should fail clearly at start-up,
 * naming the wrong variable but never printing secret values into logs.
 */
import { describe, expect, it } from "vitest";
import { parseServerEnv } from "@/lib/env-schema";

// The smallest environment that passes in development (fake values only).
const valid = {
  APP_ORIGIN: "http://localhost:3000",
  DATABASE_URL: "postgres://aidis:pw@localhost:5432/aidis",
  SESSION_SECRET: "x".repeat(32),
  MAIL_FROM: "AIDIS <no-reply@example.invalid>",
  INQUIRY_NOTIFICATION_TO: "studio@example.com",
};

// Checks defaults, error naming and production safety rules.
describe("parseServerEnv", () => {
  // Proves a complete development environment passes and gets the default settings.
  it("accepts a complete environment and applies defaults", () => {
    const env = parseServerEnv(valid);
    expect(env.APP_ENV).toBe("development");
    expect(env.MAIL_PROVIDER).toBe("console");
  });

  // Proves each bad variable is named in the error, while the secret value is not shown.
  it("names every invalid variable without echoing secret values", () => {
    const secret = "short-secret";
    let message = "";
    try {
      parseServerEnv({ ...valid, SESSION_SECRET: secret, DATABASE_URL: "mysql://x" });
    } catch (e) {
      message = (e as Error).message;
    }
    expect(message).toContain("SESSION_SECRET");
    expect(message).toContain("DATABASE_URL");
    expect(message).not.toContain(secret);
  });

  // Proves staging needs Clerk keys and may not turn Clerk off.
  it("requires Clerk keys outside development and refuses to disable Clerk there", () => {
    const staging = { ...valid, APP_ENV: "staging", CLERK_DISABLED: "true" };
    let message = "";
    try {
      parseServerEnv(staging);
    } catch (e) {
      message = (e as Error).message;
    }
    expect(message).toContain("CLERK_SECRET_KEY");
    expect(message).toContain("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY");
    expect(message).toContain("CLERK_DISABLED");
  });

  // Proves production rejects test (sk_test_) Clerk keys without printing the key.
  it("refuses Clerk development keys in production without echoing them", () => {
    const secret = "sk_test_" + "a".repeat(20);
    let message = "";
    try {
      parseServerEnv({
        ...valid,
        APP_ENV: "production",
        MAIL_PROVIDER: "console",
        CLERK_SECRET_KEY: secret,
        NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_test_x",
      });
    } catch (e) {
      message = (e as Error).message;
    }
    expect(message).toContain("sk_live_");
    expect(message).not.toContain(secret);
  });
});
