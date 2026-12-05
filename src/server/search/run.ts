import "server-only";
import { getEnv } from "../shared/env";
import type { Logger } from "../shared/logger";
import { getRedis } from "../shared/redis";
import type { SourceStatus } from "./cache";
import { searchWorks, type SearchOutcome } from "./search";
import { createAdapters } from "./sources";

/** `searchWorks` wired to this deploy's env, Redis and the global `fetch`. */
export function runSearch(
  query: string,
  opts: { log: Logger; signal?: AbortSignal; onSource?: (status: SourceStatus) => void },
): Promise<SearchOutcome> {
  return searchWorks(query, {
    adapters: createAdapters(getEnv()),
    cache: getRedis(),
    fetch,
    ...opts,
  });
}
