/**
 * @file Empty stand-in module for the `server-only` package in tests.
 *
 * What it does: exports nothing.
 *
 * Why it exists: vitest.config.ts and vitest.integration.config.ts alias
 * `server-only` to this file. The real package throws when imported outside a
 * React Server Component, which would stop server code from loading under
 * Vitest; this empty module lets those imports succeed.
 */
export {};
