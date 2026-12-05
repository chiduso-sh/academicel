import { describe, expect, it } from "vitest";
import recorded from "./__fixtures__/openalex-works.json";
import { adapterContext, captureLogger, fakeFetch } from "../testing";
import {
  OPENALEX_PER_PAGE,
  createOpenAlexAdapter,
  mapOpenAlexWork,
  parseOpenAlexResponse,
  rebuildAbstract,
} from "./openalex";

// Contract test: `openalex-works.json` is a real response, recorded 2026-12-05
// (author and venue detail trimmed to the fields we read).

describe("parseOpenAlexResponse (recorded response)", () => {
  const works = parseOpenAlexResponse(recorded);

  it("maps every record to a Work with a stable id", () => {
    expect(works).toHaveLength(recorded.results.length);
    expect(works[0]).toMatchObject({
      id: "openalex:W2296573691",
      openAlexId: "W2296573691",
      doi: "10.1016/j.paid.2016.02.085",
      title: "Mediating role of self-esteem on the relationship between mindfulness, anxiety, and depression",
      source: "openalex",
      sourceType: "paper",
      publishedDate: "2016-03-07",
      venue: "Personality and Individual Differences",
      citationCount: 272,
      isOpenAccess: false,
      url: "https://doi.org/10.1016/j.paid.2016.02.085",
    });
    expect(works[0].authors[0]).toEqual({
      name: "Badri Bajaj",
      affiliation: "Jaypee Institute of Information Technology",
    });
  });

  it("extracts the PMID from the PubMed URL", () => {
    expect(works[1].pmid).toBe("26372885");
  });

  it("rebuilds the abstract when OpenAlex has one, and leaves it out when not", () => {
    expect(works[0].abstract).toBeUndefined();
    expect(works[2].abstract?.split(" ").length).toBeGreaterThan(100);
  });
});

describe("rebuildAbstract", () => {
  it("puts words back in position order", () => {
    expect(rebuildAbstract({ world: [1], hello: [0], again: [3], "hello,": [2] })).toBe(
      "hello world hello, again",
    );
  });

  it("ignores absurd positions instead of allocating a huge array", () => {
    expect(rebuildAbstract({ ok: [0], bad: [1e9, -1] })).toBe("ok");
  });

  it("returns undefined for a missing or empty index", () => {
    expect(rebuildAbstract(null)).toBeUndefined();
    expect(rebuildAbstract({})).toBeUndefined();
  });
});

describe("mapOpenAlexWork", () => {
  const base = { id: "https://openalex.org/W1", display_name: "A title" };

  it("drops unsafe URLs", () => {
    const work = mapOpenAlexWork({
      ...base,
      primary_location: { landing_page_url: "javascript:alert(1)", pdf_url: "data:x" },
    });
    expect(work?.url).toBe("https://openalex.org/W1");
    expect(work?.pdfUrl).toBeUndefined();
  });

  it("prefers the best open-access PDF", () => {
    const work = mapOpenAlexWork({
      ...base,
      primary_location: { pdf_url: "https://publisher.example/paywalled.pdf" },
      best_oa_location: { pdf_url: "https://repo.example/free.pdf" },
    });
    expect(work?.pdfUrl).toBe("https://repo.example/free.pdf");
  });

  it("derives the arXiv id from an arXiv DOI so de-duplication can match it", () => {
    expect(mapOpenAlexWork({ ...base, doi: "https://doi.org/10.48550/arXiv.2401.01234" })).toMatchObject({
      doi: "10.48550/arxiv.2401.01234",
      arxivId: "2401.01234",
    });
  });

  it("skips records without a title", () => {
    expect(mapOpenAlexWork({ id: "https://openalex.org/W1", display_name: "  " })).toBeUndefined();
  });
});

describe("parseOpenAlexResponse", () => {
  it("skips a malformed record and keeps the rest", () => {
    const works = parseOpenAlexResponse({
      results: [{ id: 42 }, { id: "https://openalex.org/W7", display_name: "Kept" }],
    });
    expect(works.map((w) => w.id)).toEqual(["openalex:W7"]);
  });

  it("throws on a body that isn't a works list", () => {
    expect(() => parseOpenAlexResponse({ error: "nope" })).toThrow();
  });
});

describe("createOpenAlexAdapter", () => {
  it("sends the query, filters and key, and parses the reply", async () => {
    const { fetch, calls } = fakeFetch(() => Response.json(recorded));
    const adapter = createOpenAlexAdapter({ apiKey: "k-123" });

    const works = await adapter.search("mindfulness anxiety", adapterContext(fetch));

    expect(works).toHaveLength(recorded.results.length);
    const url = new URL(calls[0]);
    expect(url.origin + url.pathname).toBe("https://api.openalex.org/works");
    expect(url.searchParams.get("search")).toBe("mindfulness anxiety");
    expect(url.searchParams.get("filter")).toContain("is_retracted:false");
    expect(url.searchParams.get("per_page")).toBe(String(OPENALEX_PER_PAGE));
    expect(url.searchParams.get("api_key")).toBe("k-123");
  });

  it("omits api_key when none is configured", async () => {
    const { fetch, calls } = fakeFetch(() => Response.json({ results: [] }));
    await createOpenAlexAdapter({}).search("x", adapterContext(fetch));
    expect(new URL(calls[0]).searchParams.has("api_key")).toBe(false);
  });

  it("throws on an error status, without the URL (it holds the key) in the message", async () => {
    const { fetch } = fakeFetch(() => new Response("busy", { status: 429 }));
    const err = await createOpenAlexAdapter({ apiKey: "k-123" })
      .search("x", adapterContext(fetch))
      .catch((e: Error) => e);
    expect(err).toBeInstanceOf(Error);
    expect((err as Error).message).toBe("openalex responded 429");
  });

  it("warns when less than 20% of the daily budget is left", async () => {
    const { log, lines } = captureLogger();
    const { fetch } = fakeFetch(() =>
      Response.json(
        { results: [] },
        { headers: { "x-ratelimit-remaining-usd": "0.15", "x-ratelimit-limit-usd": "1" } },
      ),
    );
    await createOpenAlexAdapter({}).search("x", adapterContext(fetch, log));
    expect(lines).toEqual([
      expect.objectContaining({ level: "warn", event: "openalex_budget_low", remainingUsd: 0.15, limitUsd: 1 }),
    ]);
  });

  it("stays quiet when the budget is healthy or the headers are missing", async () => {
    const { log, lines } = captureLogger();
    const healthy = fakeFetch(() =>
      Response.json(
        { results: [] },
        { headers: { "x-ratelimit-remaining-usd": "0.9", "x-ratelimit-limit-usd": "1" } },
      ),
    );
    await createOpenAlexAdapter({}).search("x", adapterContext(healthy.fetch, log));
    await createOpenAlexAdapter({}).search("x", adapterContext(fakeFetch(() => Response.json({ results: [] })).fetch, log));
    expect(lines).toEqual([]);
  });
});
