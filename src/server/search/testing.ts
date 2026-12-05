import { createLogger, type Logger } from "../shared/logger";
import type { CacheStore } from "./cache";
import type { AdapterContext, Fetch } from "./sources/types";

/** Test helpers for search modules. Imported only by `*.test.ts`. */

export function captureLogger(): { log: Logger; lines: Record<string, unknown>[] } {
  const lines: Record<string, unknown>[] = [];
  return { log: createLogger({}, (line) => lines.push(JSON.parse(line))), lines };
}

/** A `fetch` that answers with `respond(url)` and records each requested URL. */
export function fakeFetch(respond: (url: string, init?: RequestInit) => Response | Promise<Response>) {
  const calls: string[] = [];
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    calls.push(url);
    return respond(url, init);
  }) as Fetch;
  return { fetch: fetchImpl, calls };
}

/** An in-memory stand-in for Upstash. Values round-trip through JSON, as they do over HTTP. */
export function memoryCache(initial: Record<string, unknown> = {}) {
  const data = new Map(Object.entries(initial));
  const sets: { key: string; ex: number }[] = [];
  const store: CacheStore = {
    async get(key) {
      return data.has(key) ? JSON.parse(JSON.stringify(data.get(key))) : null;
    },
    async set(key, value, { ex }) {
      data.set(key, JSON.parse(JSON.stringify(value)));
      sets.push({ key, ex });
      return "OK";
    },
  };
  return { store, data, sets };
}

export function adapterContext(fetchImpl: Fetch, log: Logger = captureLogger().log): AdapterContext {
  return { fetch: fetchImpl, signal: new AbortController().signal, log };
}
