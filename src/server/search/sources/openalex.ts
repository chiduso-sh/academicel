import "server-only";
import { z } from "zod";
import { safeUrl } from "@/lib/safe-url";
import { arxivIdFromDoi, clampAbstract, normalizeDoi, type Work } from "../work";
import { SourceError, USER_AGENT, type AdapterContext, type SourceAdapter } from "./types";

/**
 * OpenAlex, the primary source (ADR-0001, D9). CC0 data, so results can be
 * cached freely.
 *
 * Each search costs about $0.001 of the key's $1/day budget (the shared,
 * keyless budget is $0.10/day per IP). The response headers report what is
 * left; below 20% we log a warning so the owner sees it before searches
 * start failing.
 */

const BASE_URL = "https://api.openalex.org/works";
export const OPENALEX_PER_PAGE = 15;
const BUDGET_WARN_FRACTION = 0.2;

// Only the fields we map; keeps responses (and the cost of parsing them) small.
const SELECT = [
  "id",
  "doi",
  "display_name",
  "publication_date",
  "publication_year",
  "authorships",
  "primary_location",
  "best_oa_location",
  "open_access",
  "cited_by_count",
  "abstract_inverted_index",
  "ids",
  "type",
].join(",");

// Scholarly types only: drops datasets, paratext (covers, indexes) and the like.
const FILTER = "is_retracted:false,type:article|review|preprint|book-chapter";

const locationSchema = z
  .object({
    landing_page_url: z.string().nullish(),
    pdf_url: z.string().nullish(),
    source: z.object({ display_name: z.string().nullish() }).nullish(),
  })
  .nullish();

const openAlexWorkSchema = z.object({
  id: z.string(),
  doi: z.string().nullish(),
  display_name: z.string().nullish(),
  publication_date: z.string().nullish(),
  publication_year: z.number().nullish(),
  authorships: z
    .array(
      z.object({
        author: z.object({ display_name: z.string().nullish() }).nullish(),
        institutions: z.array(z.object({ display_name: z.string().nullish() })).nullish(),
      }),
    )
    .nullish(),
  primary_location: locationSchema,
  best_oa_location: locationSchema,
  open_access: z.object({ is_oa: z.boolean().nullish() }).nullish(),
  cited_by_count: z.number().nullish(),
  abstract_inverted_index: z.record(z.string(), z.array(z.number())).nullish(),
  ids: z.object({ pmid: z.string().nullish() }).nullish(),
});

const responseSchema = z.object({ results: z.array(z.unknown()) });

type OpenAlexWork = z.infer<typeof openAlexWorkSchema>;

/** OpenAlex ships abstracts as `{ word: [positions] }`; put the words back in order. */
export function rebuildAbstract(index: Record<string, number[]> | null | undefined): string | undefined {
  if (!index) return undefined;
  const words: string[] = [];
  for (const [word, positions] of Object.entries(index)) {
    for (const p of positions) if (Number.isInteger(p) && p >= 0 && p < 10_000) words[p] = word;
  }
  return clampAbstract(words.filter(Boolean).join(" "));
}

export function mapOpenAlexWork(raw: OpenAlexWork): Work | undefined {
  const title = raw.display_name?.replace(/\s+/g, " ").trim();
  const openAlexId = raw.id.match(/W\d+$/)?.[0];
  if (!title || !openAlexId) return undefined;

  const doi = normalizeDoi(raw.doi);
  const pmid = raw.ids?.pmid?.match(/(\d+)\/?$/)?.[1];
  const authors = (raw.authorships ?? []).flatMap((a) => {
    const name = a.author?.display_name?.trim();
    if (!name) return [];
    const affiliation = a.institutions?.[0]?.display_name?.trim() || undefined;
    return [{ name, ...(affiliation ? { affiliation } : {}) }];
  });

  return {
    id: `openalex:${openAlexId}`,
    openAlexId,
    doi,
    pmid,
    arxivId: arxivIdFromDoi(doi),
    title,
    authors,
    abstract: rebuildAbstract(raw.abstract_inverted_index),
    url:
      safeUrl(raw.primary_location?.landing_page_url) ??
      (doi ? `https://doi.org/${doi}` : `https://openalex.org/${openAlexId}`),
    source: "openalex",
    sourceType: "paper",
    publishedDate:
      raw.publication_date ?? (raw.publication_year ? String(raw.publication_year) : undefined),
    venue: raw.primary_location?.source?.display_name?.trim() || undefined,
    citationCount:
      typeof raw.cited_by_count === "number" && raw.cited_by_count >= 0
        ? Math.floor(raw.cited_by_count)
        : undefined,
    isOpenAccess: raw.open_access?.is_oa ?? undefined,
    pdfUrl: safeUrl(raw.best_oa_location?.pdf_url) ?? safeUrl(raw.primary_location?.pdf_url),
  };
}

/** Parse a response body. One malformed record is skipped, not fatal. */
export function parseOpenAlexResponse(body: unknown): Work[] {
  const parsed = responseSchema.safeParse(body);
  if (!parsed.success) throw new Error("openalex: unexpected response shape");
  return parsed.data.results.flatMap((item) => {
    const work = openAlexWorkSchema.safeParse(item);
    const mapped = work.success ? mapOpenAlexWork(work.data) : undefined;
    return mapped ? [mapped] : [];
  });
}

export function openAlexUrl(query: string, apiKey: string | undefined): string {
  const params = new URLSearchParams({
    search: query,
    filter: FILTER,
    per_page: String(OPENALEX_PER_PAGE),
    select: SELECT,
  });
  if (apiKey) params.set("api_key", apiKey);
  return `${BASE_URL}?${params}`;
}

function warnIfBudgetLow(headers: Headers, ctx: AdapterContext) {
  const remaining = Number(headers.get("x-ratelimit-remaining-usd"));
  const limit = Number(headers.get("x-ratelimit-limit-usd"));
  if (!Number.isFinite(remaining) || !Number.isFinite(limit) || limit <= 0) return;
  if (remaining / limit < BUDGET_WARN_FRACTION) {
    ctx.log.warn("openalex_budget_low", { remainingUsd: remaining, limitUsd: limit });
  }
}

export function createOpenAlexAdapter(config: { apiKey?: string }): SourceAdapter {
  return {
    id: "openalex",
    enabled: () => true,
    timeoutMs: 6_000,
    async search(query, ctx) {
      const res = await ctx.fetch(openAlexUrl(query, config.apiKey), {
        headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
        signal: ctx.signal,
        cache: "no-store",
      });
      warnIfBudgetLow(res.headers, ctx);
      if (!res.ok) throw new SourceError("openalex", res.status);
      return parseOpenAlexResponse(await res.json());
    },
  };
}
