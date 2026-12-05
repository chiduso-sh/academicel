import "server-only";
import { generateAISummary } from "@/lib/api/ai";
import type { Work } from "@/types/search";
import { getEnv } from "../shared/env";
import type { Logger } from "../shared/logger";
import { getRedis } from "../shared/redis";
import { searchWorks } from "./search";
import { createAdapters } from "./sources";
import { searchEventStream } from "./stream";

/** The search stream wired to this deploy's env, Redis, sources and summarizer. */
export function runSearchStream(query: string, opts: { log: Logger; signal: AbortSignal }) {
  return searchEventStream(query, {
    log: opts.log,
    signal: opts.signal,
    search: (q, hooks) =>
      searchWorks(q, {
        adapters: createAdapters(getEnv()),
        cache: getRedis(),
        fetch,
        log: opts.log,
        ...hooks,
      }),
    summarize,
  });
}

/**
 * Today's summarizer, unchanged, sent as a single `summary.delta`. Phase 0.4
 * replaces it with token streaming from Haiku behind the spend guard and the
 * summary cache.
 */
async function* summarize(query: string, works: Work[]): AsyncGenerator<string> {
  yield await generateAISummary(query, works);
}
