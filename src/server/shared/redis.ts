import "server-only";
import { Redis } from "@upstash/redis";
import { getEnv, type Env } from "./env";

/**
 * Upstash Redis over HTTP (works in serverless functions without a pooled
 * connection). Returns null when Redis is not configured.
 *
 * Callers decide what "no Redis" means for them: caches skip, while the AI
 * spend guard (Phase 0.4) denies the call (D47, fail closed).
 */
export function createRedis(
  env: Pick<Env, "UPSTASH_REDIS_REST_URL" | "UPSTASH_REDIS_REST_TOKEN">,
): Redis | null {
  if (!env.UPSTASH_REDIS_REST_URL || !env.UPSTASH_REDIS_REST_TOKEN) return null;
  return new Redis({ url: env.UPSTASH_REDIS_REST_URL, token: env.UPSTASH_REDIS_REST_TOKEN });
}

let client: Redis | null | undefined;

/** The shared Redis client for this server instance, or null if not configured. */
export function getRedis(): Redis | null {
  if (client === undefined) client = createRedis(getEnv());
  return client;
}
