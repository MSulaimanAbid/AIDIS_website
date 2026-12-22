import { z } from "./zod";

/**
 * Shape of the server environment. Kept free of `server-only` so it can be unit-tested;
 * application code must read values through `lib/server/env.ts`, never from here.
 */
export const serverEnvSchema = z
  .object({
    APP_ORIGIN: z.url(),
    APP_ENV: z.enum(["development", "staging", "production"]).default("development"),
    DATABASE_URL: z
      .string()
      .regex(/^postgres(ql)?:\/\//, "DATABASE_URL must be a postgres:// connection string"),
    /** Neon direct (non-pooled) connection, used only for migrations (db/cli.ts). */
    DATABASE_URL_UNPOOLED: z
      .string()
      .regex(/^postgres(ql)?:\/\//, "DATABASE_URL_UNPOOLED must be a postgres:// connection string")
      .optional(),
    SESSION_SECRET: z.string().min(32, "SESSION_SECRET must be at least 32 characters"),
    MAIL_PROVIDER: z.enum(["console"]).default("console"),
    MAIL_PROVIDER_API_KEY: z.string().optional(),
    MAIL_FROM: z.string().min(1),
    INQUIRY_NOTIFICATION_TO: z.email(),
    MONITORING_DSN: z.string().optional(),
    /** Clerk staff sign-in. Required outside development (the development sign-in is refused there). */
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: z
      .string()
      .regex(/^pk_(test|live)_/, "must be a Clerk publishable key (pk_test_… or pk_live_…)")
      .optional(),
    CLERK_SECRET_KEY: z
      .string()
      .regex(/^sk_(test|live)_/, "must be a Clerk secret key (sk_test_… or sk_live_…)")
      .optional(),
    /** Development only: turn Clerk off (automated tests use the development sign-in). */
    CLERK_DISABLED: z
      .enum(["true", "false"])
      .default("false")
      .transform((v) => v === "true"),
    /** Development-only staff sign-in (no identity provider). Never allowed outside development. */
    DEV_LOGIN_ENABLED: z
      .enum(["true", "false"])
      .default("false")
      .transform((v) => v === "true"),
  })
  .superRefine((env, ctx) => {
    if (env.DEV_LOGIN_ENABLED && env.APP_ENV !== "development") {
      ctx.addIssue({
        code: "custom",
        path: ["DEV_LOGIN_ENABLED"],
        message: "development sign-in can only be enabled when APP_ENV=development",
      });
    }
    if (env.APP_ENV !== "development") {
      if (env.CLERK_DISABLED) {
        ctx.addIssue({
          code: "custom",
          path: ["CLERK_DISABLED"],
          message: "Clerk can only be disabled when APP_ENV=development",
        });
      }
      for (const key of ["NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "CLERK_SECRET_KEY"] as const) {
        if (!env[key]) {
          ctx.addIssue({ code: "custom", path: [key], message: "required outside development" });
        }
      }
    }
    if (
      env.APP_ENV === "production" &&
      ((env.CLERK_SECRET_KEY && !env.CLERK_SECRET_KEY.startsWith("sk_live_")) ||
        (env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
          !env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY.startsWith("pk_live_")))
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["CLERK_SECRET_KEY"],
        message: "production must use the Clerk production instance (sk_live_/pk_live_ keys)",
      });
    }
    if (env.APP_ENV === "production" && env.MAIL_PROVIDER === "console") {
      ctx.addIssue({
        code: "custom",
        path: ["MAIL_PROVIDER"],
        message: "production needs a real mail provider (console only logs)",
      });
    }
  });

export type ServerEnv = z.infer<typeof serverEnvSchema>;

/** Parses a raw env record, throwing one readable error that names every bad variable (never values). */
export function parseServerEnv(raw: Record<string, string | undefined>): ServerEnv {
  const result = serverEnvSchema.safeParse(raw);
  if (!result.success) {
    const problems = result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
    throw new Error(`Invalid server environment:\n  - ${problems.join("\n  - ")}`);
  }
  return result.data;
}
