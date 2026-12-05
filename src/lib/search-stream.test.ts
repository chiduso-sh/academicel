import { describe, expect, it } from "vitest";
import type { SearchEvent } from "@/types/search";
import { SearchRequestError, streamSearch } from "./search-stream";

function ndjsonResponse(lines: string[]): Response {
  return new Response(lines.join("\n") + "\n", { headers: { "Content-Type": "application/x-ndjson" } });
}

describe("streamSearch", () => {
  it("requests the query and delivers events in order", async () => {
    const urls: string[] = [];
    const events: SearchEvent[] = [];
    await streamSearch("sleep & memory", {
      signal: new AbortController().signal,
      onEvent: (e) => events.push(e),
      fetch: (async (url: string) => {
        urls.push(url);
        return ndjsonResponse([
          '{"type":"results","results":[],"final":true}',
          '{"type":"done","cache":{"search":false,"summary":false}}',
        ]);
      }) as typeof fetch,
    });
    expect(urls).toEqual(["/api/search?q=sleep%20%26%20memory"]);
    expect(events.map((e) => e.type)).toEqual(["results", "done"]);
  });

  it("drops lines that aren't events", async () => {
    const events: SearchEvent[] = [];
    await streamSearch("q", {
      signal: new AbortController().signal,
      onEvent: (e) => events.push(e),
      fetch: (async () => ndjsonResponse(["42", '{"no":"type"}', '{"type":"done","cache":{"search":true,"summary":false}}'])) as typeof fetch,
    });
    expect(events).toHaveLength(1);
  });

  it("throws the server's message on a 400", async () => {
    const err = await streamSearch("", {
      signal: new AbortController().signal,
      onEvent: () => {},
      fetch: (async () => Response.json({ error: "Query parameter is required" }, { status: 400 })) as typeof fetch,
    }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(SearchRequestError);
    expect(err).toMatchObject({ message: "Query parameter is required", status: 400 });
  });

  it("falls back to a generic message when the error body isn't JSON", async () => {
    const err = await streamSearch("q", {
      signal: new AbortController().signal,
      onEvent: () => {},
      fetch: (async () => new Response("<html>502</html>", { status: 502 })) as typeof fetch,
    }).catch((e: unknown) => e);
    expect(err).toMatchObject({ message: "Search failed. Please try again.", status: 502 });
  });
});
