# 0004 · Phase 0.2: retrieval from OpenAlex, arXiv and YouTube

**PR:** [#4](https://github.com/chiduso-sh/academicel/pull/4), Phase 0, PR 0.2 (stacked on #3) · **Date:** 2026-12-05

## The problem

Search still ran the old code: arXiv, Semantic Scholar and YouTube were called one after another with no timeouts (audit S8, M1). Results had random ids and no de-duplication (M13), URLs went to the page unchecked (S5), and when nothing came back the route returned made-up papers (M9). Semantic Scholar's licence forbids repackaging its data (D9), and OpenAlex, the planned primary source, wasn't wired up.

## What changes for you

- **OpenAlex is now the primary source**, with arXiv for preprints and YouTube only when `YOUTUBE_API_KEY` is set. Semantic Scholar is gone.
- **All sources run in parallel**, each with its own timeout (OpenAlex 6 s, arXiv 5 s, YouTube 4 s). A slow or failing source is reported but never fails the search. If every source fails, the route returns a 503 instead of fake results.
- **Duplicates merge**: the same paper from OpenAlex and arXiv shows once and gains the arXiv PDF.
- **A 24 h Redis cache**, which silently turns off when Upstash isn't configured or is down.
- **A warning in the logs** (`openalex_budget_low`) when less than 20% of the day's OpenAlex budget is left.
- The design approval is now recorded as **D48**, and this PR's cache rules as **D49**.

## Decisions and why

- **OpenAlex costs $0.001 per search.** Without a key, the app shares a $0.10/day budget per IP (about 100 searches); a free key gives it $1/day (about 1,000). The response headers say what's left, so the budget warning costs nothing extra. The key stays optional until you create it.
- **Cache keys hash the query.** The architecture doc had the raw query in the key; a SHA-256 keeps user text out of Redis and keeps keys short.
- **Partial results aren't cached.** If OpenAlex times out once, caching the arXiv-only answer would serve it for a day.
- **arXiv drops stopwords before ANDing terms.** arXiv requires every term, so "Is mindfulness effective for anxiety?" with "is" and "for" found almost nothing. OR returned 700,000 loosely related hits.
- **Round-robin merge, not ranking yet.** Reciprocal-rank fusion comes with `RANKING_VERSION` in Phase 1.
- **The route keeps its old response shape.** `legacy.ts` maps `Work` to the old `SearchResult` so the UI keeps working; 0.3 deletes it when the stream arrives.

## How it works

Each source is an adapter with one method, `search(query, ctx)`, like interchangeable data-fetching hooks behind one interface. The orchestrator `searchWorks` checks the cache, runs every enabled adapter through `Promise.all`, and gives each one `AbortSignal.any([requestSignal, AbortSignal.timeout(ms)])`. A visitor who closes the tab therefore cancels the upstream calls too. Each adapter Zod-parses its records one at a time, so one malformed record is skipped rather than sinking the list. An `onSource` callback fires as each source settles; 0.3 will turn those into `source:done` events.

De-duplication checks identity keys strongest first: DOI, OpenAlex id, arXiv id, then a normalized title. The first copy keeps its place, and later copies fill its gaps (PDF, citations, abstract, a real journal name instead of "arXiv"). Title keys keep letters in every script, which fixes the old version, where every non-Latin title collapsed to the same empty key.

## Tests

113 tests pass (73 new). The OpenAlex and arXiv adapters are tested against real responses recorded on 2026-12-05. The YouTube fixture is hand-written from the API reference, because there's no key yet to record with. The orchestrator tests cover parallelism, per-source timeouts, client abort, skipped sources, and cache hit, miss, partial-result and Redis-down cases. A smoke test against `next start` returned 21 merged results in 2.2 s cold.

## Not in this PR

- The NDJSON stream and the client store migration (0.3).
- Ranking (RRF), recommended picks, filters in the cache key, and the latency targets (Phase 1).
- UI copy that still names Semantic Scholar and CrossRef (0.5).
- A real recorded YouTube fixture, once a key exists.
