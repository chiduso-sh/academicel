import "server-only";
import { createHash } from "node:crypto";
import { z } from "zod";
import type { Logger } from "../shared/logger";
import { sourceIdSchema, workSchema } from "./work";

/**
 * The 24 h search cache (03-architecture "Caching", ADR-0001 §6).
 *
 * The cache is an optimisation, never a dependency: with no Redis, or when
 * Redis errors, every call degrades to a miss and the search runs live.
 *
 * Keys hash the query, so no user text sits in Redis keys (D17) and long
 * queries can't make long keys.
 */

/** Bump when the cached shape or the merge rules change, so old entries are ignored. */
export const SEARCH_CACHE_VERSION = 1;
export const SEARCH_TTL_SECONDS = 24 * 60 * 60;

/** The two Redis calls the cache needs; the Upstash client satisfies this. */
export interface CacheStore {
  get(key: string): Promise<unknown>;
  set(key: string, value: unknown, options: { ex: number }): Promise<unknown>;
}

export const sourceStatusSchema = z.object({
  source: sourceIdSchema,
  status: z.enum(["ok", "failed", "skipped"]),
  count: z.number().int().nonnegative(),
  ms: z.number().nonnegative(),
});

/** Matches the `source:done` event of the streamed contract (ADR-0003). */
export type SourceStatus = z.infer<typeof sourceStatusSchema>;

const cachedSearchSchema = z.object({
  works: z.array(workSchema),
  sources: z.array(sourceStatusSchema),
});

export type CachedSearch = z.infer<typeof cachedSearchSchema>;

/**
 * `search:v{version}:{sha256(normalized, lowercased query)}`. Filters join the
 * key when they exist (Phase 1).
 */
export function searchCacheKey(normalizedQuery: string): string {
  const digest = createHash("sha256").update(normalizedQuery.toLowerCase()).digest("base64url");
  return `search:v${SEARCH_CACHE_VERSION}:${digest}`;
}

export async function readSearchCache(
  store: CacheStore,
  key: string,
  log: Logger,
): Promise<CachedSearch | undefined> {
  let raw: unknown;
  try {
    raw = await store.get(key);
  } catch (error) {
    log.warn("search_cache_error", { op: "get", error: error instanceof Error ? error : String(error) });
    return undefined;
  }
  if (raw === null || raw === undefined) return undefined;

  const parsed = cachedSearchSchema.safeParse(raw);
  if (!parsed.success) {
    // Written by an older deploy or corrupted: treat as a miss; the next write replaces it.
    log.warn("search_cache_invalid", { issues: parsed.error.issues.length });
    return undefined;
  }
  return parsed.data;
}

export async function writeSearchCache(
  store: CacheStore,
  key: string,
  value: CachedSearch,
  log: Logger,
): Promise<void> {
  try {
    await store.set(key, value, { ex: SEARCH_TTL_SECONDS });
  } catch (error) {
    log.warn("search_cache_error", { op: "set", error: error instanceof Error ? error : String(error) });
  }
}
