/**
 * @file Server-only access to the validated environment variables.
 *
 * Why it exists: code reads `serverEnv()` instead of `process.env` so every
 * value is checked once by lib/env-schema.ts and typed.
 */
import "server-only";
import { parseServerEnv, type ServerEnv } from "@/lib/env-schema";

// Parsed result, kept after the first call.
let cached: ServerEnv | undefined;

/**
 * Validated server environment.
 *
 * Input: none; reads `process.env` on the first call.
 * Output: the parsed, typed environment (the same object on later calls).
 * Throws if the variables are invalid.
 *
 * Why: lazily parsed so public pages that never touch the database or mailer
 * can still build without backend variables configured.
 */
export function serverEnv(): ServerEnv {
  cached ??= parseServerEnv(process.env);
  return cached;
}
