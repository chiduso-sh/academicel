import { describe, expect, it, vi } from "vitest";
import { searchCacheKey, type SourceStatus } from "./cache";
import { allSourcesFailed, searchWorks, type SearchDeps } from "./search";
import type { SourceAdapter } from "./sources/types";
import { captureLogger, fakeFetch, memoryCache } from "./testing";
import type { SourceId, Work } from "./work";

const work = (source: SourceId, n: number): Work => ({
  id: `${source}:${n}`,
  doi: `10.1/${source}${n}`,
  title: `${source} result number ${n}, a long title`,
  authors: [],
  url: "https://example.org",
  source,
  sourceType: source === "youtube" ? "video" : "paper",
});

/** A fake adapter: resolves with `works` after `delayMs`, or rejects; honours abort. */
function adapter(
  id: SourceId,
  behaviour: { works?: Work[]; fail?: boolean; delayMs?: number; enabled?: boolean; timeoutMs?: number },
): SourceAdapter & { calls: number } {
  const a = {
    id,
    calls: 0,
    timeoutMs: behaviour.timeoutMs ?? 1_000,
    enabled: () => behaviour.enabled ?? true,
    search: (_q: string, ctx: { signal: AbortSignal }) => {
      a.calls++;
      return new Promise<Work[]>((resolve, reject) => {
        const timer = setTimeout(() => {
          if (behaviour.fail) reject(new Error(`${id} responded 500`));
          else resolve(behaviour.works ?? []);
        }, behaviour.delayMs ?? 0);
        ctx.signal.addEventListener("abort", () => {
          clearTimeout(timer);
          reject(ctx.signal.reason);
        });
      });
    },
  };
  return a;
}

function deps(over: Partial<SearchDeps>): SearchDeps & { lines: Record<string, unknown>[] } {
  const { log, lines } = captureLogger();
  return { adapters: [], cache: null, fetch: fakeFetch(() => new Response()).fetch, log, lines, ...over };
}

describe("searchWorks", () => {
  it("queries every source in parallel and merges the results", async () => {
    const d = deps({
      adapters: [
        adapter("openalex", { works: [work("openalex", 1), work("openalex", 2)], delayMs: 100 }),
        adapter("arxiv", { works: [work("arxiv", 1)], delayMs: 100 }),
      ],
    });
    const started = performance.now();
    const out = await searchWorks("q", d);

    expect(performance.now() - started).toBeLessThan(190); // parallel, not 200 ms in series
    expect(out.works.map((w) => w.id)).toEqual(["openalex:1", "arxiv:1", "openalex:2"]);
    expect(out.sources.map((s) => [s.source, s.status, s.count])).toEqual([
      ["openalex", "ok", 2],
      ["arxiv", "ok", 1],
    ]);
    expect(out.cache).toBe("off");
  });

  it("reports a failing source and still returns the others", async () => {
    const d = deps({
      adapters: [adapter("openalex", { fail: true }), adapter("arxiv", { works: [work("arxiv", 1)] })],
    });
    const out = await searchWorks("q", d);
    expect(out.works).toHaveLength(1);
    expect(out.sources[0]).toMatchObject({ source: "openalex", status: "failed", count: 0 });
    expect(d.lines).toEqual([
      expect.objectContaining({ level: "warn", event: "source_failed", source: "openalex", reason: "error" }),
    ]);
  });

  it("times out a slow source on its own budget", async () => {
    const d = deps({
      adapters: [
        adapter("openalex", { works: [work("openalex", 1)] }),
        adapter("arxiv", { works: [work("arxiv", 1)], delayMs: 5_000, timeoutMs: 30 }),
      ],
    });
    const out = await searchWorks("q", d);
    expect(out.sources[1]).toMatchObject({ source: "arxiv", status: "failed" });
    expect(out.sources[1].ms).toBeLessThan(1_000);
    expect(d.lines[0]).toMatchObject({ event: "source_failed", source: "arxiv", reason: "timeout" });
  });

  it("skips a disabled source without calling it", async () => {
    const youtube = adapter("youtube", { enabled: false });
    const out = await searchWorks("q", deps({ adapters: [adapter("openalex", {}), youtube] }));
    expect(youtube.calls).toBe(0);
    expect(out.sources[1]).toEqual({ source: "youtube", status: "skipped", count: 0, ms: 0 });
  });

  it("calls onSource as each source settles, fastest first", async () => {
    const seen: SourceStatus["source"][] = [];
    await searchWorks(
      "q",
      deps({
        adapters: [adapter("openalex", { delayMs: 40 }), adapter("arxiv", { delayMs: 0 })],
        onSource: (s) => seen.push(s.source),
      }),
    );
    expect(seen).toEqual(["arxiv", "openalex"]);
  });

  it("sends one early snapshot when the primary source answers first", async () => {
    const onPartial = vi.fn();
    const out = await searchWorks(
      "q",
      deps({
        adapters: [
          adapter("openalex", { works: [work("openalex", 1)], delayMs: 0 }),
          adapter("arxiv", { works: [work("arxiv", 1)], delayMs: 40 }),
        ],
        onPartial,
      }),
    );
    expect(onPartial).toHaveBeenCalledTimes(1);
    expect(onPartial.mock.calls[0][0].map((w: Work) => w.id)).toEqual(["openalex:1"]);
    expect(out.works.map((w) => w.id)).toEqual(["openalex:1", "arxiv:1"]);
  });

  it("includes sources that beat the primary in the early snapshot", async () => {
    const onPartial = vi.fn();
    await searchWorks(
      "q",
      deps({
        adapters: [
          adapter("openalex", { works: [work("openalex", 1)], delayMs: 30 }),
          adapter("arxiv", { works: [work("arxiv", 1)], delayMs: 0 }),
          adapter("youtube", { works: [work("youtube", 1)], delayMs: 80 }),
        ],
        onPartial,
      }),
    );
    expect(onPartial.mock.calls[0][0].map((w: Work) => w.id)).toEqual(["openalex:1", "arxiv:1"]);
  });

  it("sends no early snapshot when the primary is last, failed, or the answer is cached", async () => {
    const onPartial = vi.fn();
    await searchWorks(
      "q",
      deps({ adapters: [adapter("openalex", { delayMs: 30 }), adapter("arxiv", { delayMs: 0 })], onPartial }),
    );
    await searchWorks(
      "q",
      deps({ adapters: [adapter("openalex", { fail: true }), adapter("arxiv", { delayMs: 30 })], onPartial }),
    );
    const cache = memoryCache();
    const twoSources = [adapter("openalex", {}), adapter("arxiv", { delayMs: 20 })];
    await searchWorks("q", deps({ adapters: twoSources, cache: cache.store }));
    await searchWorks("q", deps({ adapters: twoSources, cache: cache.store, onPartial }));
    expect(onPartial).not.toHaveBeenCalled();
  });

  it("stops upstream calls when the client goes away", async () => {
    const controller = new AbortController();
    const d = deps({ adapters: [adapter("openalex", { delayMs: 5_000 })], signal: controller.signal });
    const pending = searchWorks("q", d);
    controller.abort();
    const out = await pending;
    expect(out.sources[0].status).toBe("failed");
    expect(d.lines[0]).toMatchObject({ reason: "aborted" });
  });

  describe("with a cache", () => {
    it("writes a complete result and serves the next search from it", async () => {
      const cache = memoryCache();
      const openalex = adapter("openalex", { works: [work("openalex", 1)] });
      const first = await searchWorks("sleep memory", deps({ adapters: [openalex], cache: cache.store }));
      const second = await searchWorks("sleep memory", deps({ adapters: [openalex], cache: cache.store }));

      expect(first.cache).toBe("miss");
      expect(second).toEqual({ ...first, cache: "hit" });
      expect(openalex.calls).toBe(1);
      expect(cache.sets.map((s) => s.key)).toEqual([searchCacheKey("sleep memory")]);
    });

    it("replays cached source statuses through onSource", async () => {
      const cache = memoryCache();
      await searchWorks("q", deps({ adapters: [adapter("openalex", {})], cache: cache.store }));
      const onSource = vi.fn();
      await searchWorks("q", deps({ adapters: [adapter("openalex", {})], cache: cache.store, onSource }));
      expect(onSource).toHaveBeenCalledWith(expect.objectContaining({ source: "openalex", status: "ok" }));
    });

    it("does not cache a partial result when a source failed", async () => {
      const cache = memoryCache();
      await searchWorks(
        "q",
        deps({ adapters: [adapter("openalex", { fail: true }), adapter("arxiv", {})], cache: cache.store }),
      );
      expect(cache.sets).toEqual([]);
    });

    it("still caches when a source was only skipped", async () => {
      const cache = memoryCache();
      await searchWorks(
        "q",
        deps({ adapters: [adapter("openalex", {}), adapter("youtube", { enabled: false })], cache: cache.store }),
      );
      expect(cache.sets).toHaveLength(1);
    });

    it("searches live when Redis is down", async () => {
      const broken = { get: () => Promise.reject(new Error("down")), set: () => Promise.reject(new Error("down")) };
      const out = await searchWorks("q", deps({ adapters: [adapter("openalex", { works: [work("openalex", 1)] })], cache: broken }));
      expect(out.works).toHaveLength(1);
      expect(out.cache).toBe("miss");
    });
  });
});

describe("allSourcesFailed", () => {
  const s = (status: SourceStatus["status"]): SourceStatus => ({ source: "openalex", status, count: 0, ms: 0 });

  it("is true only when every attempted source failed", () => {
    expect(allSourcesFailed([s("failed"), s("failed"), s("skipped")])).toBe(true);
    expect(allSourcesFailed([s("failed"), s("ok")])).toBe(false);
    expect(allSourcesFailed([s("skipped")])).toBe(false);
    expect(allSourcesFailed([])).toBe(false);
  });
});
