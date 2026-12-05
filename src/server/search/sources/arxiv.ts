import "server-only";
import { z } from "zod";
import { clampAbstract, type Work } from "../work";
import { decodeXml } from "./decode";
import { SourceError, USER_AGENT, type SourceAdapter } from "./types";

/**
 * arXiv preprints (ADR-0001). The API returns Atom XML. We read the few tags
 * we need with small regexes rather than adding an XML parser dependency;
 * the extracted fields are then Zod-checked like any other provider data.
 *
 * arXiv asks clients to pace requests, so it gets a short timeout and is
 * never required for a response.
 */

const BASE_URL = "https://export.arxiv.org/api/query";
export const ARXIV_MAX_RESULTS = 6;
const MAX_TERMS = 12;

// Question words and connectives. arXiv ANDs every term, so "is", "for" and
// "how" would shrink a natural-language question to almost no results.
const STOPWORDS = new Set(
  "a an and are as at be by can could do does for from has have how i if in into is it its of on or should than that the their there these this to vs was what when where which who why will with would".split(
    " ",
  ),
);

/** Turn a free-text question into arXiv's `all:term AND all:term` syntax. */
export function arxivSearchQuery(query: string): string {
  const terms = query
    .toLowerCase()
    .split(/\s+/)
    // Keep letters, digits and inner hyphens; arXiv's syntax treats () " : as operators.
    .map((t) => t.replace(/[^\p{L}\p{N}-]+/gu, "").replace(/^-+|-+$/g, ""))
    .filter(Boolean);
  const content = terms.filter((t) => !STOPWORDS.has(t));
  const chosen = (content.length > 0 ? content : terms).slice(0, MAX_TERMS);
  return chosen.map((t) => `all:${t}`).join(" AND ");
}

function tag(xml: string, name: string): string | undefined {
  const match = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`));
  return match ? decodeXml(match[1]).replace(/\s+/g, " ").trim() : undefined;
}

const entrySchema = z.object({
  // <id>http://arxiv.org/abs/2401.01234v2</id>; old-style ids look like hep-th/9901001v1.
  idUrl: z.string().regex(/\/abs\/[\w./-]+$/),
  title: z.string().min(1),
  summary: z.string().optional(),
  published: z.string().optional(),
  authors: z.array(z.string().min(1)),
  journalRef: z.string().optional(),
});

export function parseArxivFeed(xml: string): Work[] {
  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) ?? [];
  return entries.flatMap((entry): Work[] => {
    const parsed = entrySchema.safeParse({
      idUrl: tag(entry, "id"),
      title: tag(entry, "title"),
      summary: tag(entry, "summary"),
      published: tag(entry, "published"),
      authors: (entry.match(/<author>[\s\S]*?<\/author>/g) ?? []).flatMap((a) => tag(a, "name") ?? []),
      journalRef: tag(entry, "arxiv:journal_ref"),
    });
    // Error entries (bad query) have an id like http://arxiv.org/api/errors#... and are dropped here.
    if (!parsed.success) return [];

    const e = parsed.data;
    const arxivId = e.idUrl.split("/abs/")[1].replace(/v\d+$/, "");
    return [
      {
        id: `arxiv:${arxivId}`,
        arxivId,
        doi: `10.48550/arxiv.${arxivId}`.toLowerCase(),
        title: e.title,
        authors: e.authors.map((name) => ({ name })),
        abstract: clampAbstract(e.summary),
        url: `https://arxiv.org/abs/${arxivId}`,
        pdfUrl: `https://arxiv.org/pdf/${arxivId}`,
        isOpenAccess: true,
        source: "arxiv",
        sourceType: "paper",
        publishedDate: e.published?.slice(0, 10),
        venue: e.journalRef ?? "arXiv",
      },
    ];
  });
}

export function arxivUrl(query: string): string {
  const params = new URLSearchParams({
    search_query: arxivSearchQuery(query),
    start: "0",
    max_results: String(ARXIV_MAX_RESULTS),
    sortBy: "relevance",
    sortOrder: "descending",
  });
  return `${BASE_URL}?${params}`;
}

export function createArxivAdapter(): SourceAdapter {
  return {
    id: "arxiv",
    enabled: () => true,
    timeoutMs: 5_000,
    async search(query, ctx) {
      const res = await ctx.fetch(arxivUrl(query), {
        headers: { "User-Agent": USER_AGENT },
        signal: ctx.signal,
        cache: "no-store",
      });
      if (!res.ok) throw new SourceError("arxiv", res.status);
      return parseArxivFeed(await res.text());
    },
  };
}
