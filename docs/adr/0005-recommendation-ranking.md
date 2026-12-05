# 0005 · Deterministic recommendation ranking

**Status:** Accepted · **Date:** 2026-12-05 · **Decisions:** D7, D15, D28, D31, D32, D46

## Context

Phase 1 adds "Recommended sources": the most authoritative, highly rated studies for a query. Relevance ranking answers "what matches"; this answers "what should I trust and read first". Letting an LLM choose would be expensive, unrepeatable and hard to explain, and could surface retracted or fabricated work.

## Decision

The score is computed **deterministically on the server** from OpenAlex fields. Claude only writes a one-line "why recommended" per pick.

**Candidates:** a separate OpenAlex query for the normalized query and filters, sorted by impact, excluding `is_retracted = true` and works without an abstract ([ADR-0001](0001-retrieval-and-sources.md)).

**Impact band** from `citation_normalized_percentile` (field- and year-normalized):

| Band | Rule |
|---|---|
| `top1` | In the top 1% for its field and year |
| `top10` | In the top 10% |
| `rest` | Everything else |

**Evidence level** from `study_designs`: meta-analysis or systematic review (2) > RCT (1) > other (0). It applies in every field (D28).

**Ordering:** band first; inside a band, evidence level breaks ties; then FWCI; then citation count. Evidence never lifts a work into a higher band (D31).

**The set of 5** (D32):

1. **3 landmarks**: all-time candidates in the order above.
2. **2 recent**: published in the last 3 years, ordered by FWCI (with the same band and evidence tie-breaks).
3. At most **2** reviews or meta-analyses in the set; if a third would be picked, skip to the next candidate.
4. No duplicates between the two groups. If fewer than 5 qualify, show fewer.

**Reasons:** one Claude call per uncached recommended set writes one sentence per pick, grounded in that pick's abstract and the computed signals. It counts against the app-wide daily cap but not the user's quota, and is cached with the picks for 7 days. If AI is unavailable, the UI shows a deterministic label ("Top 1% cited · Meta-analysis").

Weights and thresholds live in one config module, versioned by `RANKING_VERSION`, which is part of the cache key.

## Alternatives considered

| Option | Why not |
|---|---|
| LLM picks the papers | Costly, non-deterministic, can hallucinate, can't be unit-tested |
| Raw citation count | Biased toward old papers and high-citation fields |
| Evidence boost only in health and life sciences | The product owner chose to apply it in every field (D28) |
| Evidence as a multiplier on impact | Could lift a weak RCT above a landmark; the tie-breaker rule avoids that |
| Re-rank the relevance results | Relevance results are not sorted by impact, so the most authoritative work may not be in them |

## Consequences

- Ranking is a pure function of OpenAlex fields: fully unit-testable with fixtures for bands, tie-breaks, the review cap and exclusions.
- The quality of picks depends on OpenAlex's `study_designs` and percentile data. Missing values count as `other` and `rest`; they never exclude a work by themselves.
- Applying the evidence boost in every field rarely matters outside health and life sciences, because few works there carry an RCT or meta-analysis label.
- Each pick shows its band and evidence label, and a "How we rank" popover explains the rule, so the ranking is transparent.
- Changing a threshold means bumping `RANKING_VERSION`, which invalidates cached picks.
