# Architecture decision records

An ADR records one decision that is costly to reverse: its context, the options considered, what we chose, and what follows from it. The full list of settled decisions (D1–D47) is the [decision register](../sdlc/00-decisions.md); ADRs exist for the subset that shapes the architecture.

**Rules:** ADRs are numbered and never edited after acceptance except to change their status. To change a decision, write a new ADR that supersedes the old one and link both ways.

| # | Title | Status | Decisions |
|---|---|---|---|
| [0001](0001-retrieval-and-sources.md) | Retrieval: federated sources with OpenAlex as primary | Accepted | D5, D8, D9, D10, D15 |
| [0002](0002-authentication.md) | Authentication with self-hosted Better Auth | Accepted | D4, D13, D21, D22, D23, D36 |
| [0003](0003-streamed-search-contract.md) | One streamed NDJSON search endpoint | Accepted | D14, D30, D33, D45 |
| [0004](0004-data-model.md) | Data model: canonical works, Drizzle on Neon, no pgvector | Accepted | D16, D17, D18, D24 |
| [0005](0005-recommendation-ranking.md) | Deterministic recommendation ranking | Accepted | D7, D15, D28, D31, D32, D46 |
| [0006](0006-quotas-spend-cap-abuse.md) | Quotas, hard spend cap and abuse protection | Accepted | D3, D11, D12, D34, D35, D40, D42, D43, D44, D47 |

## Template

```md
# NNNN · Title

**Status:** Proposed | Accepted | Superseded by NNNN · **Date:** YYYY-MM-DD · **Decisions:** Dn

## Context
## Decision
## Alternatives considered
## Consequences
```
