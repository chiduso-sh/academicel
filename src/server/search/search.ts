import "server-only";
import type { Logger } from "../shared/logger";
import {
  readSearchCache,
  searchCacheKey,
  writeSearchCache,
  type CacheStore,
  type SourceStatus,
} from "./cache";
import { mergeSourceResults } from "./merge";
import type { Fetch, SourceAdapter } from "./sources/types";
import type { Work } from "./work";

/**
 * The search orchestrator (03-architecture, "Components"): check the cache,
 * fan out to every source in parallel with its own timeout, merge and
 * de-duplicate, write the cache.
 *
 * A failed or slow source becomes a "failed" status; it never fails the
 * search. `onSource` fires as each source settles, so the streamed route can
 * send `source:done` events as they happen, and `onPartial` fires once with an
 * early snapshot when the primary source answers before the others (ADR-0003).
 */

export interface SearchDeps {
  adapters: readonly SourceAdapter[];
  /** Null when Redis isn't configured: every search runs live. */
  cache: CacheStore | null;
  fetch: Fetch;
  log: Logger;
  /** The request's signal, so a client that leaves stops the upstream calls. */
  signal?: AbortSignal;
  onSource?: (status: SourceStatus) => void;
  /**
   * Called at most once, when the primary source (the first adapter) settles
   * while others are still running, with the merged results so far.
   */
  onPartial?: (works: Work[]) => void;
}

export interface SearchOutcome {
  works: Work[];
  sources: SourceStatus[];
  cache: "hit" | "miss" | "off";
}

type FailureReason = "timeout" | "aborted" | "error";

function failureReason(error: unknown, parent: AbortSignal | undefined): FailureReason {
  if (parent?.aborted) return "aborted";
  if (error instanceof Error && error.name === "TimeoutError") return "timeout";
  return "error";
}

async function runSource(
  adapter: SourceAdapter,
  query: string,
  deps: SearchDeps,
): Promise<{ status: SourceStatus; works: Work[] }> {
  if (!adapter.enabled()) {
    return { status: { source: adapter.id, status: "skipped", count: 0, ms: 0 }, works: [] };
  }

  const started = performance.now();
  const timeout = AbortSignal.timeout(adapter.timeoutMs);
  const signal = deps.signal ? AbortSignal.any([deps.signal, timeout]) : timeout;
  const elapsed = () => Math.round(performance.now() - started);

  try {
    const works = await adapter.search(query, { signal, fetch: deps.fetch, log: deps.log });
    return { status: { source: adapter.id, status: "ok", count: works.length, ms: elapsed() }, works };
  } catch (error) {
    const ms = elapsed();
    deps.log.warn("source_failed", {
      source: adapter.id,
      reason: failureReason(error, deps.signal),
      ms,
      error: error instanceof Error ? error : String(error),
    });
    return { status: { source: adapter.id, status: "failed", count: 0, ms }, works: [] };
  }
}

/** `query` must already be normalized (see `normalizeQuery`). */
export async function searchWorks(query: string, deps: SearchDeps): Promise<SearchOutcome> {
  const key = searchCacheKey(query);

  if (deps.cache) {
    const cached = await readSearchCache(deps.cache, key, deps.log);
    if (cached) {
      cached.sources.forEach((s) => deps.onSource?.(s));
      return { works: cached.works, sources: cached.sources, cache: "hit" };
    }
  }

  const soFar: (Work[] | undefined)[] = deps.adapters.map(() => undefined);
  let remaining = deps.adapters.length;

  const settled = await Promise.all(
    deps.adapters.map(async (adapter, i) => {
      const result = await runSource(adapter, query, deps);
      soFar[i] = result.works;
      remaining--;
      deps.onSource?.(result.status);
      if (i === 0 && remaining > 0 && result.status.status === "ok") {
        deps.onPartial?.(mergeSourceResults(soFar.filter((w): w is Work[] => w !== undefined)));
      }
      return result;
    }),
  );

  const sources = settled.map((r) => r.status);
  const works = mergeSourceResults(settled.map((r) => r.works));

  // Cache only complete answers: if a source failed, the next search should
  // try it again rather than serve a partial list for a day.
  const complete = sources.every((s) => s.status !== "failed");
  if (deps.cache && complete && !deps.signal?.aborted) {
    await writeSearchCache(deps.cache, key, { works, sources }, deps.log);
  }

  return { works, sources, cache: deps.cache ? "miss" : "off" };
}

/** True when every source that should have answered failed; the caller reports an outage. */
export function allSourcesFailed(sources: readonly SourceStatus[]): boolean {
  const attempted = sources.filter((s) => s.status !== "skipped");
  return attempted.length > 0 && attempted.every((s) => s.status === "failed");
}
