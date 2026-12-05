# 0001 · Retrieval: federated sources with OpenAlex as primary

**Status:** Accepted · **Date:** 2026-12-05 · **Decisions:** D5, D8, D9, D10, D15

## Context

Academicel needs broad scholarly coverage (all fields, including biomedicine), stable identifiers for de-duplication and saving, and impact signals for ranking. It runs on a $0 budget (D39) on Vercel serverless functions, so it cannot run a crawler or host a large index.

The current code searches arXiv, Semantic Scholar and YouTube in series. Semantic Scholar's licence prohibits repackaging its data, and commercial use is unclear. Crossref overlaps almost entirely with OpenAlex for metadata.

## Decision

1. **Hybrid retrieval:** query live APIs in parallel on every cache miss and cache the merged result. No own index unless the cold-latency target (< 1.5 s p95) fails after Phase 1 tuning.
2. **v1 sources:**
   - **OpenAlex** (primary): about 250M works, CC0 data, field-normalized impact (`fwci`, `citation_normalized_percentile`), `study_designs`, `is_retracted`, `related_works`, PMIDs.
   - **arXiv**: preprints, especially CS, physics and maths, often ahead of OpenAlex indexing.
   - **YouTube**: lectures and explainers, only when `YOUTUBE_API_KEY` is set. No mock videos.
3. **Dropped:** Semantic Scholar (licence) and Crossref (redundant).
4. **PubMed through OpenAlex.** Works carry PMID links and study designs. A direct NCBI E-utilities adapter is added only if beta usage shows coverage gaps.
5. **Recommended sources come from a separate OpenAlex query** sorted by impact, not from re-ranking the relevance results ([ADR-0005](0005-recommendation-ranking.md)). It runs in parallel with the main fan-out and is cached with the search.
6. **OpenAlex free key:** 30 req/s and a $1/day budget for the whole app. A 24 h Redis cache per normalized query and filters, a 7-day cache for recommended picks, and a daily request counter with a log alert at 80% of the budget. The Member plan is out of scope at $0.

Every adapter implements one interface and Zod-parses the provider response:

```ts
interface SourceAdapter {
  id: "openalex" | "arxiv" | "youtube";
  enabled(): boolean;                       // e.g. YouTube needs a key
  search(q: NormalizedQuery, filters: Filters, signal: AbortSignal): Promise<Work[]>;
}
```

## Alternatives considered

| Option | Why not |
|---|---|
| Own index (Postgres FTS or a search service) | Ingestion, storage and freshness cost money and time; only justified if live latency fails |
| Semantic Scholar | Licence forbids repackaging; key limit 1 RPS |
| Crossref | Same metadata as OpenAlex without impact or study-design fields |
| Direct PubMed (E-utilities) now | Extra adapter and rate limits for coverage OpenAlex mostly provides; revisit with data |
| Europe PMC | Not evaluated in depth (its docs were blocked to automated fetching); a candidate if PubMed gaps appear |

## Consequences

- One provider (OpenAlex) is a single point of failure for most results. arXiv still answers, the UI shows per-source status, and cached queries survive an outage.
- The $1/day OpenAlex budget caps cold searches app-wide. How many requests $1 buys is unconfirmed; the counter threshold is calibrated in the first week. Over budget, cold searches fall back to arXiv only.
- arXiv asks clients to pace requests, so it gets a short timeout and is never required for a response.
- Cached OpenAlex data can be stored freely (CC0). arXiv metadata is cached under its own terms (metadata is CC0; we do not cache PDFs).
- Adding a source later means one adapter plus contract tests against recorded responses (MSW).
