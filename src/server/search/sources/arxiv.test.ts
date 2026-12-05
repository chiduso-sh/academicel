import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { adapterContext, fakeFetch } from "../testing";
import { arxivSearchQuery, arxivUrl, createArxivAdapter, parseArxivFeed } from "./arxiv";
import { decodeXml } from "./decode";

// Contract test: a real Atom feed, recorded 2026-12-05.
const recorded = readFileSync(new URL("./__fixtures__/arxiv-feed.xml", import.meta.url), "utf8");

const entry = (inner: string) => `<feed><entry>${inner}</entry></feed>`;

describe("parseArxivFeed (recorded feed)", () => {
  const works = parseArxivFeed(recorded);

  it("maps each entry with a version-free id", () => {
    expect(works).toHaveLength(2);
    expect(works[0]).toMatchObject({
      id: "arxiv:2503.10589",
      arxivId: "2503.10589",
      doi: "10.48550/arxiv.2503.10589",
      title: "Long Context Tuning for Video Generation",
      url: "https://arxiv.org/abs/2503.10589",
      pdfUrl: "https://arxiv.org/pdf/2503.10589",
      source: "arxiv",
      sourceType: "paper",
      publishedDate: "2025-03-13",
      isOpenAccess: true,
    });
    expect(works[0].authors.length).toBeGreaterThan(0);
    expect(works[0].abstract).toMatch(/^Recent advances in video generation/);
  });
});

describe("parseArxivFeed", () => {
  it("decodes entities in titles and author names", () => {
    const [work] = parseArxivFeed(
      entry(
        `<id>http://arxiv.org/abs/2401.00001v3</id><title>Q&amp;A with &lt;tags&gt; &#x2014; done</title>` +
          `<author><name>Ren&#233;e O&apos;Neil</name></author>`,
      ),
    );
    expect(work.title).toBe("Q&A with <tags> — done");
    expect(work.authors).toEqual([{ name: "Renée O'Neil" }]);
  });

  it("handles old-style ids", () => {
    const [work] = parseArxivFeed(entry(`<id>http://arxiv.org/abs/hep-th/9901001v1</id><title>Old</title>`));
    expect(work.id).toBe("arxiv:hep-th/9901001");
  });

  it("drops the error entry arXiv returns for a bad query", () => {
    const errorFeed = entry(`<id>http://arxiv.org/api/errors#incorrect_id_format</id><title>Error</title>`);
    expect(parseArxivFeed(errorFeed)).toEqual([]);
  });

  it("drops entries without a title", () => {
    expect(parseArxivFeed(entry(`<id>http://arxiv.org/abs/2401.00001v1</id><title> </title>`))).toEqual([]);
  });

  it("uses the journal reference as the venue when present", () => {
    const [work] = parseArxivFeed(
      entry(
        `<id>http://arxiv.org/abs/2401.00001v1</id><title>T</title><arxiv:journal_ref>Nature 600, 1 (2024)</arxiv:journal_ref>`,
      ),
    );
    expect(work.venue).toBe("Nature 600, 1 (2024)");
  });
});

describe("decodeXml", () => {
  it("leaves unknown or invalid entities alone", () => {
    expect(decodeXml("&nbsp; &#0; &#xFFFFFFF;")).toBe("&nbsp; &#0; &#xFFFFFFF;");
  });
});

describe("arxivSearchQuery", () => {
  it("drops question words and ANDs the rest", () => {
    expect(arxivSearchQuery("How do transformers handle long context?")).toBe(
      "all:transformers AND all:handle AND all:long AND all:context",
    );
  });

  it("strips arXiv operator characters", () => {
    expect(arxivSearchQuery('"graph" (neural) ti:networks')).toBe("all:graph AND all:neural AND all:tinetworks");
  });

  it("keeps all terms when every word is a stopword", () => {
    expect(arxivSearchQuery("what is it")).toBe("all:what AND all:is AND all:it");
  });

  it("keeps non-Latin terms and inner hyphens", () => {
    expect(arxivSearchQuery("self-attention 注意力")).toBe("all:self-attention AND all:注意力");
  });

  it("caps the number of terms", () => {
    const query = Array.from({ length: 20 }, (_, i) => `term${i}`).join(" ");
    expect(arxivSearchQuery(query).split(" AND ")).toHaveLength(12);
  });
});

describe("createArxivAdapter", () => {
  it("requests the feed and parses it", async () => {
    const { fetch, calls } = fakeFetch(() => new Response(recorded));
    const works = await createArxivAdapter().search("transformers long context", adapterContext(fetch));
    expect(works).toHaveLength(2);
    expect(calls[0]).toBe(arxivUrl("transformers long context"));
    expect(new URL(calls[0]).searchParams.get("search_query")).toBe(
      "all:transformers AND all:long AND all:context",
    );
  });

  it("throws on an error status", async () => {
    const { fetch } = fakeFetch(() => new Response("", { status: 503 }));
    await expect(createArxivAdapter().search("x", adapterContext(fetch))).rejects.toThrow("arxiv responded 503");
  });
});
