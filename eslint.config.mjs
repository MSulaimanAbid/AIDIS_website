/**
 * @file ESLint configuration for the whole project.
 *
 * What it does: starts from Next.js's Core Web Vitals and TypeScript rule sets,
 * adds a project rule that bans importing `zod` directly, and sets the folders
 * ESLint skips.
 *
 * Why it exists: `npx eslint` and `next lint`-style checks read this file to
 * keep code consistent and catch common React/Next.js mistakes.
 */
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Zod must be configured before any schema is built (lib/zod.ts explains why).
  {
    // lib/zod.ts is the one file allowed to import "zod" itself.
    ignores: ["lib/zod.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        { paths: [{ name: "zod", message: 'Import { z } from "@/lib/zod" instead.' }] },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
