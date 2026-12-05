# 00 · Decision register

**SDLC phase:** Requirements · **Date:** 2026-12-05 · **Status:** approved by the product owner in the architecture grilling session.

This is the record of settled decisions. Other docs cite them as **D1–D47**. Decisions 39–44 re-scoped the project to a **$0-budget portfolio demo**, and they override earlier entries where the two conflict (D1, D3, D11, D12 were revised in place). Do not re-open a decision without a new ADR that supersedes it.

The costly-to-reverse decisions also have an ADR in [`docs/adr/`](../adr/README.md) that records context, alternatives and consequences.

| # | Decision |
|---|---|
| 1 | **Revised (Q39):** a portfolio demo on free tiers. Keep the full architecture (Postgres, Redis, auth, streaming) for CV value, built to scale but not paid for at scale |
| 2 | Vercel, plus Neon (Postgres) and Upstash (Redis); design around serverless limits |
| 3 | Free, with AI quotas under a hard ceiling (see 40). No pricing or billing in v1 (pricing section removed) |
| 4 | Anonymous search and AI; login adds cross-device library sync and higher quotas. The localStorage library stays for anonymous users |
| 5 | Hybrid retrieval: federated live APIs plus cache. OpenAlex is the primary source. No own index unless the cold-latency target fails |
| 6 | AI v1: grounded summary plus chat. Phase 1 adds structured outputs (model-generated follow-ups, key findings) and **recommended sources** (most authoritative and highly rated studies, PubMed included). A deep-research agent comes later, as a separate feature |
| 7 | The recommendation score is computed deterministically on the server: field-normalized impact (FWCI / citation percentile), an evidence-level boost, a recency window, and retracted works excluded. Claude only writes a one-line "why recommended" per pick |
| 8 | PubMed works come through OpenAlex (PMID links, `study_designs`). A direct NCBI E-utilities adapter only if beta shows coverage gaps |
| 9 | v1 sources: OpenAlex, arXiv, YouTube (only with a key). **Semantic Scholar dropped** (its licence forbids repackaging, and commercial use is unclear). **Crossref dropped** (redundant with OpenAlex) |
| 10 | OpenAlex free key ($1/day budget shared by the whole app), a 24 h Redis cache per normalized query and filters, and an alert at 80% of the daily budget. Upgrade to the Member plan only if beta data says so |
| 11 | **Revised (Q41):** the user chose `claude-haiku-5-5` for summaries and chat, because of budget. The model is set by the `ANTHROPIC_MODEL` env var. Run the 30-query side-by-side against Sonnet 5.5 and Opus 5.5 once (about $1.50); the user then decides whether Sonnet is worth it. Rough cost per summary: Haiku ~$0.0008, Sonnet ~$0.016, Opus ~$0.032 |
| 12 | Meter AI calls only (summaries and chat). Searches are rate-limited (about 30/min/IP). Anonymous identity: signed httpOnly cookie, then IP. Quotas: anonymous about 5/day, signed-in about 20/day (see 40) |
| 13 | **Better Auth**, self-hosted on Neon. Chosen for being well known, free and secure, and for CV signal. Auth.js now points new projects to Better Auth; Clerk and Auth0 were rejected |
| 14 | **One streamed search endpoint** (NDJSON events: `source:done`, `results`, `recommended`, `summary.delta`, `followups`, `done`) plus a 24 h summary cache keyed on (normalized query, ordered top-5 ids, model, prompt version) |
| 15 | Recommended sources come from a **separate OpenAlex query**, sorted by impact with the evidence boost, cached with the search |
| 16 | A canonical `works` table keyed by OpenAlex id or DOI; saved items and notes reference it |
| 17 | Server-side search history only for signed-in users, kept 90 days, with clear-history and account deletion. Anonymous queries only as aggregate counts; no query text in logs or analytics |
| 18 | No pgvector in v1. "Related work" uses OpenAlex `related_works`. pgvector plus an embeddings vendor only when semantic library search is built |
| 19 | Chat is grounded in the current results' abstracts or a chosen collection (a prompt-cached context block) with `[n]` citations. No mid-chat search tool in v1 |
| 20 | One Next.js app with server feature folders `src/server/{search,ai,library,auth}` behind interfaces; routes and pages stay thin. No monorepo, no separate backend |
| 21 | Passwordless sign-in: Google, GitHub, **ORCID**, and email magic link via Resend. Optional passkeys and TOTP MFA |
| 22 | Roles: `user` plus `admin` (Better Auth admin plugin) for quota overrides, bans and a spend dashboard. Ownership checks in the server layer |
| 23 | Anonymous users: localStorage library, signed-cookie plus Redis quotas, one-time import on first sign-in. Not the Better Auth anonymous plugin |
| 24 | Drizzle ORM and migrations, on Neon's serverless driver |
| 25 | Zod at every boundary: API input, env vars checked at startup, external API responses |
| 26 | Sentry, Vercel Analytics and Speed Insights, and structured JSON logs per request (request id, per-source latency, tokens, cost, cache hit or miss). No OpenTelemetry yet |
| 27 | Tests: Vitest unit tests; contract tests for each adapter against recorded responses (MSW); Playwright on preview deploys; the 30-query LLM side-by-side as a regression check |
| 28 | Evidence-level boost applies **always**, in every field (the user overrode the recommendation to limit it to health and life sciences) |
| 29 | A preview deploy per PR with its own Neon branch and a dev Redis; production from `master`; flags via env or Vercel Edge Config |
| 30 | If Claude is down or a user is over quota: results and recommended sources still render, and the summary slot explains why it's missing and when quota resets |
| 31 | The evidence boost is a **tie-breaker inside impact bands** (top 1% / top 10% / rest): meta-analysis or systematic review > RCT > other. Evidence never lifts a paper into a higher band. Each pick shows its evidence label |
| 32 | The recommended set has 5 picks: 3 all-time landmarks and 2 recent (last 3 years, by FWCI). At most 2 reviews or meta-analyses; never retracted; an abstract is required |
| 33 | Cache TTLs: search 24 h, recommended 7 days, summary 24 h. `PROMPT_VERSION` / `RANKING_VERSION` in every key |
| 34 | Rate limits and quotas via `@upstash/ratelimit` (sliding window), keyed by user id, then cookie id, then IP |
| 35 | An invisible Cloudflare Turnstile check before an anonymous user's first AI call per session; signed-in users skip it |
| 36 | The local library merges on first sign-in: match on canonical work id, merge collections by name, never delete, run once (a flag on the user) |
| 37 | Phase 2 ships delete account (cascade), export (JSON plus BibTeX), and a privacy page stating the retention above |
| 38 | Phase 0 rebuilds on the new structure, reusing branch pieces: `safeUrl`, the buffered SSE parser (refit to NDJSON), parallel fan-out and de-duplication, the store migration, copy and dead-code cleanup, the Next 16.5 upgrade and dependency pruning. Replace hand-written validation with Zod, the in-memory limiter with Upstash, and the two-call search with one stream |
| 39 | Budget reality: **$0/month infrastructure** (Vercel Hobby, Neon, Upstash, OpenAlex, Better Auth, Resend and Sentry free tiers) plus a few dollars of prepaid AI credit |
| 40 | Hard spending cap in three layers: (1) **$5 Anthropic prepaid credits, auto-reload off**; (2) an app-wide daily AI cap in Redis (about 150 answers/day); (3) per-user quotas (12). Hitting any layer falls back to the no-summary path (30) |
| 41 | See 11 (Haiku 5.5 by default) |
| 42 | Pre-warm the summary cache for the 8 landing example prompts, refreshed weekly by Vercel Cron, so the usual demo clicks cost $0 and load instantly |
| 43 | No bring-your-own-API-key: handling visitors' keys is a security liability |
| 44 | Be upfront about limits: a small "Demo · daily AI limit" badge, and clear messages when a limit is hit |
| 45 | **Added in the design pass (confirmed 2026-12-05):** the search stream also carries `summary.unavailable` (implements 30), `findings` (implements 6) and `error` (closes the stream cleanly). See ADR-0003 |
| 46 | **Added in the design pass (confirmed 2026-12-05):** recommendation reasons count against the app-wide daily cap only, not the user's quota, and are cached 7 days with the picks. See ADR-0005 |
| 47 | **Added in the design pass (confirmed 2026-12-05):** the spend guard fails closed: if Redis is unreachable, AI calls are denied. See ADR-0006 |
| 48 | **Design approved (2026-12-05):** the product owner approved the Claude Design handoff `design_handoff_academicel_landing_search/`: landing **2a** (layout 1a plus motion) and search **2b** (layout 1c plus the live stream). The design gate in 02-plan is passed; UI PRs follow that handoff. Only desktop (1280 px) was designed, so mobile and dark mode reflow from it |
| 49 | **Added in PR 0.2 (2026-12-05):** search cache keys hash the normalized, lowercased query (`search:v1:{sha256}`), so no query text sits in Redis keys (extends D17). A search is cached only when no source failed, so an outage is not served for 24 h |

**Open inputs:** none. The AI spend ceiling is set by D40: $5 prepaid Anthropic credit, auto-reload off.

## Out of scope at $0 (revisit only with a budget)

- The OpenAlex Member plan (D10 says upgrade "if beta data says so"; at $5k/yr it is out of scope for this project).
- Paid tiers of Vercel, Neon, Upstash, Resend or Sentry. If a free tier runs out, the app degrades (D30, D40) rather than spending.
