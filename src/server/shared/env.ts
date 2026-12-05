import "server-only";
import { z } from "zod";

/**
 * Server environment, validated once at startup (see src/instrumentation.ts).
 * An invalid env stops the server from booting instead of failing on the
 * first request that needs the bad value.
 *
 * In Phase 0.1 every service key is optional: the app runs without them and
 * the features that need them degrade (no cache without Redis, demo data
 * without Anthropic). Later PRs make keys required where a feature depends
 * on them.
 */

// An empty value in .env ("FOO=") means "not set", not "set to the empty string".
const optionalString = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
  z.string().trim().min(1).optional(),
);

const optionalUrl = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
  z.url({ protocol: /^https$/ }).optional(),
);

export const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

    // Claude (D11): Haiku 5.5 unless the env says otherwise.
    ANTHROPIC_API_KEY: optionalString,
    ANTHROPIC_MODEL: z.preprocess(
      (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
      z.string().trim().min(1).default("claude-haiku-5-5"),
    ),

    // Sources (D9, D10).
    OPENALEX_API_KEY: optionalString,
    YOUTUBE_API_KEY: optionalString,

    // Upstash Redis (D2): caches, rate limits, quotas.
    UPSTASH_REDIS_REST_URL: optionalUrl,
    UPSTASH_REDIS_REST_TOKEN: optionalString,
  })
  .refine(
    (env) => Boolean(env.UPSTASH_REDIS_REST_URL) === Boolean(env.UPSTASH_REDIS_REST_TOKEN),
    {
      message: "Set both UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN, or neither",
      path: ["UPSTASH_REDIS_REST_URL"],
    },
  );

export type Env = z.infer<typeof envSchema>;

export class EnvError extends Error {
  constructor(readonly issues: string[]) {
    super(`Invalid environment:\n${issues.map((i) => `  - ${i}`).join("\n")}`);
    this.name = "EnvError";
  }
}

/**
 * Parse an env source. Error messages name the variable and the problem,
 * never the value, so secrets cannot leak into logs.
 */
export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    throw new EnvError(
      result.error.issues.map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`),
    );
  }
  return result.data;
}

let cached: Env | undefined;

/** The validated env for this server instance. */
export function getEnv(): Env {
  cached ??= parseEnv(process.env);
  return cached;
}
