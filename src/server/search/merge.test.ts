import { describe, expect, it } from "vitest";
import { MAX_RESULTS, dedupe, interleave, mergeSourceResults, titleKey } from "./merge";
import type { Work } from "./work";

const paper = (over: Partial<Work> & Pick<Work, "id" | "title">): Work => ({
  authors: [],
  url: "https://example.org",
  source: "openalex",
  sourceType: "paper",
  ...over,
});

describe("interleave", () => {
  it("takes one from each list in turn", () => {
    expect(interleave([["a1", "a2", "a3"], ["b1"], [], ["c1", "c2"]])).toEqual(["a1", "b1", "c1", "a2", "c2", "a3"]);
  });

  it("handles no lists", () => {
    expect(interleave([])).toEqual([]);
  });
});

describe("titleKey", () => {
  it("ignores case, punctuation and accents", () => {
    expect(titleKey("Attention Is All You Need.")).toBe(titleKey("attention is all you need"));
    expect(titleKey("Étude sur la mémoire du sommeil")).toBe(titleKey("Etude sur la memoire du sommeil"));
  });

  it("keeps non-Latin titles distinct instead of collapsing them to nothing", () => {
    const a = titleKey("注意力机制在长文本建模中的应用研究");
    const b = titleKey("睡眠对记忆巩固影响的系统综述与分析");
    expect(a).toBeDefined();
    expect(a).not.toBe(b);
  });

  it("gives no key for short generic titles", () => {
    expect(titleKey("Introduction")).toBeUndefined();
  });
});

describe("dedupe", () => {
  it("merges the same paper from OpenAlex and arXiv via the arXiv DOI", () => {
    const fromOpenAlex = paper({
      id: "openalex:W1",
      openAlexId: "W1",
      doi: "10.48550/arxiv.2401.01234",
      arxivId: "2401.01234",
      title: "Long context transformers",
      citationCount: 40,
    });
    const fromArxiv = paper({
      id: "arxiv:2401.01234",
      source: "arxiv",
      arxivId: "2401.01234",
      doi: "10.48550/arxiv.2401.01234",
      title: "Long Context Transformers",
      pdfUrl: "https://arxiv.org/pdf/2401.01234",
      abstract: "We study…",
    });

    const [merged, ...rest] = dedupe([fromOpenAlex, fromArxiv]);

    expect(rest).toEqual([]);
    expect(merged).toMatchObject({
      id: "openalex:W1",
      citationCount: 40,
      pdfUrl: "https://arxiv.org/pdf/2401.01234",
      abstract: "We study…",
    });
  });

  it("matches a published version and its preprint by title when the DOIs differ", () => {
    const works = dedupe([
      paper({ id: "openalex:W2", doi: "10.1000/journal.5", title: "Sleep and memory consolidation in adults", venue: "Sleep" }),
      paper({
        id: "arxiv:2001.00002",
        source: "arxiv",
        doi: "10.48550/arxiv.2001.00002",
        title: "Sleep and Memory Consolidation in Adults",
        venue: "arXiv",
      }),
    ]);
    expect(works).toHaveLength(1);
    expect(works[0].venue).toBe("Sleep");
  });

  it("upgrades the placeholder venue 'arXiv' to a journal name", () => {
    const [w] = dedupe([
      paper({ id: "arxiv:1", source: "arxiv", arxivId: "1", title: "A paper with a long enough title", venue: "arXiv" }),
      paper({ id: "openalex:W3", arxivId: "1", title: "Different", venue: "NeurIPS" }),
    ]);
    expect(w.venue).toBe("NeurIPS");
  });

  it("chains: a third copy that only matches the second still merges", () => {
    const works = dedupe([
      paper({ id: "a", doi: "10.1/x", title: "First copy has its own long title" }),
      paper({ id: "b", doi: "10.1/x", openAlexId: "W9", title: "Second copy, also distinct title" }),
      paper({ id: "c", openAlexId: "W9", title: "Third copy, matched only by OpenAlex id" }),
    ]);
    expect(works.map((w) => w.id)).toEqual(["a"]);
  });

  it("never merges videos by title", () => {
    const video = (id: string): Work => ({
      id,
      videoId: id,
      title: "Lecture 1: Introduction to machine learning",
      authors: [],
      url: `https://www.youtube.com/watch?v=${id}`,
      source: "youtube",
      sourceType: "video",
    });
    expect(dedupe([video("aaaaaaaaaaa"), video("bbbbbbbbbbb")])).toHaveLength(2);
  });

  it("does not mutate its input", () => {
    const a = paper({ id: "a", doi: "10.1/y", title: "Some long enough paper title" });
    const b = paper({ id: "b", doi: "10.1/y", title: "Some long enough paper title", citationCount: 5 });
    dedupe([a, b]);
    expect(a.citationCount).toBeUndefined();
  });
});

describe("mergeSourceResults", () => {
  it("interleaves, de-duplicates and caps the list", () => {
    const many = (prefix: string) =>
      Array.from({ length: 20 }, (_, i) => paper({ id: `${prefix}${i}`, doi: `10.1/${prefix}${i}`, title: `${prefix} paper number ${i} with a title` }));
    const merged = mergeSourceResults([many("a"), many("b")]);
    expect(merged).toHaveLength(MAX_RESULTS);
    expect(merged.slice(0, 4).map((w) => w.id)).toEqual(["a0", "b0", "a1", "b1"]);
  });
});
