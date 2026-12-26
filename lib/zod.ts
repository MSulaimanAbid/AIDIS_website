/**
 * @file The project's single entry point for Zod (validation library).
 *
 * What it does: switches off Zod's eval-based ("JIT") validators and re-exports `z`.
 *
 * Why it exists: the site's Content Security Policy blocks eval, and Zod's
 * check for it shows up as a CSP error in Firefox's console. The setting has
 * to be in place before any schema is built, so every module imports `z` from
 * here, never from "zod" (eslint.config.mjs enforces this).
 */
import { z } from "zod";

// Must run before any schema is built (see the file docstring).
z.config({ jitless: true });

export { z };
