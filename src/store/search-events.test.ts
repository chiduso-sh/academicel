import { describe, expect, it } from "vitest";
import type { SearchEvent, Work } from "@/types/search";
import { reduceSearchEvent, startSearchState, type SearchSlice } from "./search-events";

const work = (id: string, source: Work["source"] = "openalex"): Work => ({
  id,
  title: `Title ${id}`,
  authors: [{ name: "A" }],
  abstract: "Abstract text",
  url: "https://example.org",
  source,
  sourceType: "paper",
});

const run = (events: SearchEvent[], from: SearchSlice = startSearchState("q")) =>
  events.reduce(reduceSearchEvent, from);

describe("reduceSearchEvent", () => {
  it("starts loading, shows results on the first snapshot, then streams the summary", () => {
    const start = startSearchState("sleep");
    expect(start).toMatchObject({ query: "sleep", isLoading: true, results: [] });

    const afterResults = run([{ type: "results", results: [work("a")], final: true }], start);
    expect(afterResults).toMatchObject({ isLoading: false, isStreaming: true, totalCount: 1 });
    expect(afterResults.results[0]).toMatchObject({ id: "a", source: "OpenAlex", summary: "Abstract text" });

    const done = run(
      [
        { type: "summary.delta", text: "Sleep " },
        { type: "summary.delta", text: "helps [1]." },
        { type: "done", cache: { search: false, summary: false } },
      ],
      afterResults,
    );
    expect(done).toMatchObject({ aiSummary: "Sleep helps [1].", isStreaming: false, isLoading: false });
  });

  it("replaces results on each snapshot instead of appending", () => {
    const state = run([
      { type: "results", results: [work("a")], final: false },
      { type: "results", results: [work("b"), work("a")], final: true },
    ]);
    expect(state.results.map((r) => r.id)).toEqual(["b", "a"]);
  });

  it("does not expect a summary after the early snapshot", () => {
    expect(run([{ type: "results", results: [work("a")], final: false }]).isStreaming).toBe(false);
  });

  it("does not expect a summary when the final snapshot is empty", () => {
    expect(run([{ type: "results", results: [], final: true }]).isStreaming).toBe(false);
  });

  it("tracks one status per source", () => {
    const state = run([
      { type: "source:done", source: "openalex", status: "ok", count: 3, ms: 400 },
      { type: "source:done", source: "youtube", status: "skipped", count: 0, ms: 0 },
    ]);
    expect(state.sources).toEqual([
      { source: "openalex", status: "ok", count: 3, ms: 400 },
      { source: "youtube", status: "skipped", count: 0, ms: 0 },
    ]);
  });

  it("records why the summary is missing", () => {
    const state = run([
      { type: "results", results: [work("a")], final: true },
      { type: "summary.unavailable", reason: "ai_down" },
    ]);
    expect(state).toMatchObject({ isStreaming: false, summaryUnavailable: "ai_down" });
  });

  it("stops loading and keeps the message on error", () => {
    const state = run([{ type: "error", message: "Sources are down." }]);
    expect(state).toMatchObject({ isLoading: false, isStreaming: false, error: "Sources are down." });
  });

  it("ignores event types it doesn't know", () => {
    const before = startSearchState("q");
    const unknown = { type: "recommended", picks: [] } as unknown as SearchEvent;
    expect(reduceSearchEvent(before, unknown)).toBe(before);
  });
});
