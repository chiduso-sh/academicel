# 0001 · Architecture decisions, ADRs and the updated SDLC docs

**PR:** [#1](https://github.com/chiduso-sh/academicel/pull/1), docs only, no code changes · **Date:** 2026-12-05

## The problem

The audit, plan, architecture and design brief in `docs/sdlc/` were written before the architecture grilling session, so they described a different product: Semantic Scholar and Crossref as sources, pgvector as a core part, Auth.js or Clerk for auth, and a two-call search. The grilling session settled 44 decisions, then re-scoped Academicel to a $0 portfolio demo. Those decisions lived only in a temporary handoff file.

## What changes for you

- **`docs/sdlc/00-decisions.md`** is now the single list of settled decisions, D1–D47, inside the repo. D45–D47 are the three you confirmed in this session: the extra stream events, recommendation reasons counting against the daily cap only, and the spend guard denying AI calls when Redis is down.
- **`docs/adr/`** holds six ADRs for the decisions that are expensive to undo: retrieval, auth, the streaming contract, the data model, ranking, and quotas and spend.
- **`02-plan.md`** now has a design-approval gate before Phase 0, and Phase 0 is five small PRs instead of one big one.
- **`03-architecture.md`** shows the target system: `src/server/{search,ai,library,auth}`, the single streamed search, caches, and the three-layer spend cap.
- **`04-design-brief.md`** adds recommended sources, limit messages and the demo badge, and the sign-in and account screens, ready for Claude Design.

## Decisions and why

- **A register plus ADRs, not just ADRs.** Forty-seven one-line decisions are easy to scan; only the ones that shape the architecture deserve the full context-alternatives-consequences write-up. An ADR is never edited after acceptance; a new one supersedes it.
- **Phase 0 as five PRs.** The branch attempt failed partly because it changed everything at once. Small PRs keep each one buildable and give each its own article.
- **Free-tier limits are listed as "to confirm", not stated.** They weren't verified during the design session, and stale numbers are worse than none.

## How it works

The search contract in ADR-0003 is the piece the UI is built around. One `GET /api/search` returns a stream of JSON lines (`source:done`, `results`, `recommended`, `summary.delta`, …). On the client, think of it as a reducer receiving actions: each line is dispatched, and `results` and `recommended` are **snapshots**, so the reducer replaces state rather than pushing onto it, like `setResults(next)` instead of `setResults(r => [...r, ...next])`. That keeps the list correct when a slower source reorders the ranking.

The spend guard in ADR-0006 works like a protected route wrapping every Claude call: one function, `authorizeAiCall`, checks Turnstile, the user's quota, and the app-wide daily cap, in that order, and returns either "allowed" or a reason and reset time that the UI shows in the summary slot.

## Tests

Nothing to run: this PR changes only Markdown. Links between the docs were checked with a script, and every remaining mention of Semantic Scholar, Crossref, Clerk or pgvector is a deliberate "dropped, and why".

## Not in this PR

- No code. The partial Phase 0 on `chore/audit-hardening-cleanup` stays as it is and is not merged.
- No design yet: the brief goes to Claude Design next, and Phase 0 starts only after you approve the design.
- Account setup ($5 Anthropic credit with auto-reload off, Upstash, OpenAlex key, Turnstile) is yours to do before Phase 0 merges.
