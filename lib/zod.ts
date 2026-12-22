import { z } from "zod";

/*
 * Zod with eval-based ("JIT") validators switched off. The site's Content Security Policy blocks
 * eval, and Zod's check for it shows up as a CSP error in Firefox's console. The setting has to
 * be in place before any schema is built, so every module imports `z` from here, never from "zod".
 */
z.config({ jitless: true });

export { z };
