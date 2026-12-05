import { describe, expect, it } from "vitest";
import {
  SEARCH_CACHE_VERSION,
  SEARCH_TTL_SECONDS,
  readSearchCache,
  searchCacheKey,
  writeSearchCache,
  type CacheStore,
  type CachedSearch,
} from "./cache";
import { captureLogger, memoryCache } from "./testing";

const entry: CachedSearch = {
  works: [
    {
      id: "openalex:W1",
      title: "A paper",
      authors: [{ name: "A. Author" }],
      url: "https://doi.org/10.1/x",
      source: "openalex",
      sourceType: "paper",
    },
  ],
  sources: [{ source: "openalex", status: "ok", count: 1, ms: 300 }],
};

const failing: CacheStore = {
  get: () => Promise.reject(new Error("ECONNRESET")),
  set: () => Promise.reject(new Error("ECONNRESET")),
};

describe("searchCacheKey", () => {
  it("is versioned and case-insensitive", () => {
    const key = searchCacheKey("Sleep and Memory");
    expect(key.startsWith(`search:v${SEARCH_CACHE_VERSION}:`)).toBe(true);
    expect(key).toBe(searchCacheKey("sleep and memory"));
    expect(key).not.toBe(searchCacheKey("sleep and memory loss"));
  });

  it("never contains the query text", () => {
    expect(searchCacheKey("mindfulness anxiety")).not.toMatch(/mindfulness|anxiety/);
  });
});

describe("readSearchCache / writeSearchCache", () => {
  it("round-trips an entry with a 24 h TTL", async () => {
    const { store, sets } = memoryCache();
    const { log } = captureLogger();
    await writeSearchCache(store, "k", entry, log);
    expect(sets).toEqual([{ key: "k", ex: SEARCH_TTL_SECONDS }]);
    expect(await readSearchCache(store, "k", log)).toEqual(entry);
  });

  it("returns undefined on a miss", async () => {
    expect(await readSearchCache(memoryCache().store, "nope", captureLogger().log)).toBeUndefined();
  });

  it("treats an entry of the wrong shape as a miss and says so", async () => {
    const { store } = memoryCache({ k: { works: [{ id: 1 }], sources: [] } });
    const { log, lines } = captureLogger();
    expect(await readSearchCache(store, "k", log)).toBeUndefined();
    expect(lines).toEqual([expect.objectContaining({ level: "warn", event: "search_cache_invalid" })]);
  });

  it("degrades to a miss when Redis errors, and never throws", async () => {
    const { log, lines } = captureLogger();
    expect(await readSearchCache(failing, "k", log)).toBeUndefined();
    await expect(writeSearchCache(failing, "k", entry, log)).resolves.toBeUndefined();
    expect(lines.map((l) => [l.event, l.op])).toEqual([
      ["search_cache_error", "get"],
      ["search_cache_error", "set"],
    ]);
  });
});
