import "server-only";
import { parseServerEnv, type ServerEnv } from "@/lib/env-schema";

let cached: ServerEnv | undefined;

/**
 * Validated server environment. Lazily parsed so public pages that never touch the
 * database or mailer can still build without backend variables configured.
 */
export function serverEnv(): ServerEnv {
  cached ??= parseServerEnv(process.env);
  return cached;
}
