import { describe, expect, it } from "vitest";
import { searchEventSchema, type SearchEvent, type SourceStatus, type Work } from "@/types/search";
import type { SearchOutcome } from "./search";
import {
  SEARCH_FAILED_MESSAGE,
  SOURCES_DOWN_MESSAGE,
  encodeEvent,
  searchEventStream,
  type SearchHooks,
  type StreamDeps,
} from "./stream";
import { captureLogger } from "./testing";

const work = (id: string): Work => ({
  id,
  title: `Title ${id}`,
  authors: [],
  url: "https://example.org",
  source: "openalex",
  sourceType: "paper",
});

const ok = (source: SourceStatus["source"], count = 1): SourceStatus => ({ source, status: "ok", count, ms: 10 });

/** Read the whole stream, check every line against the contract schema, and return the events. */
async function collect(stream: ReadableStream<Uint8Array>): Promise<SearchEvent[]> {
  const text = await new Response(stream).text();
  expect(text.endsWith("\n")).toBe(true);
  return text
    .trimEnd()
    .split("\n")
    .map((line) => searchEventSchema.parse(JSON.parse(line)));
}

async function* chunks(...parts: string[]) {
  for (const p of parts) yield p;
}

function deps(over: Partial<StreamDeps> = {}): StreamDeps & { lines: Record<string, unknown>[] } {
  const { log, lines } = captureLogger();
  const outcome: SearchOutcome = { works: [work("a")], sources: [ok("openalex")], cache: "miss" };
  return {
    search: async (_q, hooks: SearchHooks) => {
      outcome.sources.forEach(hooks.onSource);
      return outcome;
    },
    summarize: () => chunks("Hello ", "[1]."),
    log,
    lines,
    ...over,
  };
}

describe("encodeEvent", () => {
  it("writes one line per event even when text contains newlines", () => {
    const line = encodeEvent({ type: "summary.delta", text: "a\nb\r\nc d" });
    expect(line.split("\n")).toHaveLength(2);
    expect(JSON.parse(line)).toEqual({ type: "summary.delta", text: "a\nb\r\nc d" });
  });
});

describe("searchEventStream", () => {
  it("streams sources, results, then the summary, and ends with done", async () => {
    const events = await collect(searchEventStream("q", deps()));
    expect(events).toEqual([
      { type: "source:done", source: "openalex", status: "ok", count: 1, ms: 10 },
      { type: "results", results: [work("a")], final: true },
      { type: "summary.delta", text: "Hello " },
      { type: "summary.delta", text: "[1]." },
      { type: "done", cache: { search: false, summary: false } },
    ]);
  });

  it("sends the early snapshot before the final one", async () => {
    const d = deps({
      search: async (_q, hooks) => {
        hooks.onSource(ok("openalex"));
        hooks.onPartial([work("a")]);
        hooks.onSource(ok("arxiv"));
        return { works: [work("a"), work("b")], sources: [ok("openalex"), ok("arxiv")], cache: "miss" };
      },
    });
    const types = (await collect(searchEventStream("q", d))).map((e) =>
      e.type === "results" ? `results:${e.final}` : e.type,
    );
    expect(types).toEqual([
      "source:done",
      "results:false",
      "source:done",
      "results:true",
      "summary.delta",
      "summary.delta",
      "done",
    ]);
  });

  it("starts the summary only after the final results, with those results", async () => {
    const seen: string[] = [];
    const d = deps({
      summarize: (_q, works) => {
        seen.push(works.map((w) => w.id).join(","));
        return chunks("x");
      },
    });
    await collect(searchEventStream("q", d));
    expect(seen).toEqual(["a"]);
  });

  it("reports a summary failure as summary.unavailable, keeping the results", async () => {
    const d = deps({
      summarize: async function* () {
        throw new Error("anthropic 529");
      },
    });
    const events = await collect(searchEventStream("q", d));
    expect(events.map((e) => e.type)).toEqual(["source:done", "results", "summary.unavailable", "done"]);
    expect(events[2]).toEqual({ type: "summary.unavailable", reason: "ai_down" });
    expect(d.lines).toContainEqual(expect.objectContaining({ level: "warn", event: "summary_failed" }));
  });

  it("skips the summary when there are no results", async () => {
    let called = false;
    const d = deps({
      search: async () => ({ works: [], sources: [ok("openalex", 0)], cache: "miss" }),
      summarize: () => {
        called = true;
        return chunks();
      },
    });
    const events = await collect(searchEventStream("q", d));
    expect(events.map((e) => e.type)).toEqual(["results", "done"]);
    expect(called).toBe(false);
  });

  it("sends error then done when every source failed", async () => {
    const failed: SourceStatus = { source: "openalex", status: "failed", count: 0, ms: 6000 };
    const d = deps({ search: async () => ({ works: [], sources: [failed], cache: "miss" }) });
    const events = await collect(searchEventStream("q", d));
    expect(events).toEqual([
      { type: "error", message: SOURCES_DOWN_MESSAGE },
      { type: "done", cache: { search: false, summary: false } },
    ]);
  });

  it("sends a generic error, never internals, when the search throws", async () => {
    const d = deps({
      search: async () => {
        throw new Error("secret internal detail");
      },
    });
    const events = await collect(searchEventStream("q", d));
    expect(events).toEqual([
      { type: "error", message: SEARCH_FAILED_MESSAGE },
      { type: "done", cache: { search: false, summary: false } },
    ]);
    expect(d.lines).toContainEqual(expect.objectContaining({ level: "error", event: "search_stream_failed" }));
  });

  it("marks a search cache hit in done", async () => {
    const d = deps({ search: async () => ({ works: [work("a")], sources: [ok("openalex")], cache: "hit" }) });
    const events = await collect(searchEventStream("q", d));
    expect(events.at(-1)).toEqual({ type: "done", cache: { search: true, summary: false } });
  });

  it("aborts upstream work and stops writing when the client cancels", async () => {
    let searchSignal: AbortSignal | undefined;
    let release!: () => void;
    const d = deps({
      search: (_q, hooks) => {
        searchSignal = hooks.signal;
        return new Promise((resolve) => {
          release = () => resolve({ works: [work("a")], sources: [ok("openalex")], cache: "miss" });
        });
      },
    });
    const stream = searchEventStream("q", d);
    const reader = stream.getReader();
    await new Promise((r) => setTimeout(r, 0));
    await reader.cancel();
    expect(searchSignal?.aborted).toBe(true);
    release();
    await new Promise((r) => setTimeout(r, 0));
    expect(d.lines).toContainEqual(expect.objectContaining({ event: "search_stream_done", aborted: true }));
  });

  it("logs one outcome line without the query text", async () => {
    const d = deps();
    await collect(searchEventStream("my private question", d));
    const done = d.lines.find((l) => l.event === "search_stream_done");
    expect(done).toMatchObject({ cache: "miss", results: 1, summary: "streamed", aborted: false });
    expect(JSON.stringify(d.lines)).not.toContain("private question");
  });
});
