import { describe, expect, it } from "vitest";
import { createLogger } from "./logger";

function capture() {
  const lines: Record<string, unknown>[] = [];
  const log = createLogger({}, (line) => lines.push(JSON.parse(line)));
  return { log, lines };
}

describe("createLogger", () => {
  it("writes one JSON object per call with level, event and timestamp", () => {
    const { log, lines } = capture();
    log.info("search_done", { results: 12 });
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ level: "info", event: "search_done", results: 12 });
    expect(typeof lines[0].ts).toBe("string");
  });

  it("carries child fields on every line", () => {
    const { log, lines } = capture();
    const child = log.child({ requestId: "r1" });
    child.warn("slow_source", { source: "arxiv" });
    expect(lines[0]).toMatchObject({ requestId: "r1", source: "arxiv", level: "warn" });
  });

  it("drops fields that could hold user text or secrets (D17)", () => {
    const { log, lines } = capture();
    log.info("event", {
      q: "my private query",
      query: "x",
      message: "x",
      history: [],
      prompt: "x",
      apiKey: "x",
      Authorization: "Bearer x",
      results: 3,
    });
    expect(lines[0]).toEqual(expect.objectContaining({ results: 3 }));
    for (const key of ["q", "query", "message", "history", "prompt", "apiKey", "Authorization"]) {
      expect(lines[0]).not.toHaveProperty(key);
    }
  });

  it("redacts in child base fields too", () => {
    const { log, lines } = capture();
    log.child({ query: "secret" }).info("event");
    expect(lines[0]).not.toHaveProperty("query");
  });

  it("serializes errors with name and message", () => {
    const { log, lines } = capture();
    log.error("failed", { error: new TypeError("boom") });
    expect(lines[0].error).toMatchObject({ name: "TypeError", message: "boom" });
  });

  it("omits undefined fields", () => {
    const { log, lines } = capture();
    log.info("event", { cache: undefined });
    expect(lines[0]).not.toHaveProperty("cache");
  });
});
