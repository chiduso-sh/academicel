# 02 · Delivery plan (SDLC)

**SDLC phase:** Planning · **Updated:** 2026-12-05, to match the [decision register](00-decisions.md) · Companion docs: [01-audit.md](01-audit.md) · [03-architecture.md](03-architecture.md) · [04-design-brief.md](04-design-brief.md) · [ADRs](../adr/README.md)

## Product goal

Help a researcher go from a question to a short list of trustworthy sources, plus a grounded summary they can cite, in under 10 seconds. Results start appearing within 1.5 s.

**Project shape:** a $0-budget portfolio demo (D1, D39). The architecture is production-grade (Postgres, Redis, auth, streaming) for CV value; usage is capped so it never costs more than the $5 prepaid AI credit (D40).

## How every phase runs

Each phase goes through the same loop. Nothing merges without the exit gate.

1. **Requirements:** user stories with acceptance criteria, in the phase's issue.
2. **Design:** an ADR in `docs/adr/` for any decision that is costly to reverse; screens follow the approved Claude Design output.
3. **Implementation:** short-lived branches off `master` and small PRs. Each PR ships an article in `docs/articles/` (indexed in `docs/articles/README.md`, linked from the PR description).
4. **Verification:** CI runs lint, typecheck, Vitest, adapter contract tests (MSW, recorded responses), `next build` and `npm audit --omit=dev --audit-level=high`. From Phase 1, Playwright smoke tests run against the preview deploy (D27).
5. **Release:** a preview deploy per PR with its own Neon branch (D29). Risky features sit behind env flags. Production deploys from `master`.
6. **Operate:** watch error rate, p95 latency per source, cache hit rate, OpenAlex daily usage and AI spend against the caps; feed what we learn into the next phase.

**Definition of done:** acceptance criteria met · tests added for new logic · no new lint or audit findings · empty, loading, streaming, error, over-limit and demo states built to the approved design · no paid call without a cap · article written.

## Gate before Phase 0: design approval

1. Docs and ADRs updated to the decision register (this revision).
2. [04-design-brief.md](04-design-brief.md) handed to Claude Design.
3. The product owner approves the design. Phase 0 starts on a fresh branch only after that.

**Owner actions before Phase 0 merges:** buy $5 Anthropic credit with auto-reload off; create free Upstash, OpenAlex-key and Cloudflare Turnstile accounts. Neon, Resend and Sentry can wait until the phase that needs them.

## Phase 0: Stabilize on the new structure

Rebuild on `src/server/{search,ai,library,auth}` (D20), reusing the branch pieces listed in D38. Ships as several small PRs, in order:

| PR | Scope | Reuses from the branch |
|---|---|---|
| 0.1 Foundation | Server feature folders and `server-only`; Zod env (boot fails on bad env) and input schemas; Redis client; JSON request logger; Vitest + GitHub Actions CI | Next 16.5 upgrade, dependency pruning |
| 0.2 Retrieval | `SourceAdapter` with OpenAlex, arXiv and YouTube (key only) adapters, Zod-parsed responses; parallel fan-out with per-source timeouts; de-duplication; 24 h search cache; Semantic Scholar removed (D9) | Fan-out, de-duplication, arXiv parser, `safeUrl` |
| 0.3 One stream | `GET /api/search` as NDJSON (`source:done`, `results`, `summary.delta`, `summary.unavailable`, `done`); client NDJSON reader; store migration; two-call search removed | Buffered SSE parser refit to NDJSON, store migration |
| 0.4 AI with caps | Haiku 5.5 via `ANTHROPIC_MODEL`; 24 h summary cache; spend guard (Upstash per-identity quotas, app-wide daily cap, Turnstile for anonymous); graceful no-summary path; "Demo · daily AI limit" badge; chat grounded in current results with the same guard | Prompt hardening (system prompt + tagged data) |
| 0.5 Cleanup | Truthful copy, dead code and fabricated content removed, a11y fixes from the audit, README | Copy and dead-code cleanup |

- **Exit:** 0 lint problems · 0 high or critical prod advisories · tests green · `next build` passes · results render before the summary · every AI path goes through the spend guard (unit-tested) · no Semantic Scholar or Crossref code left.

## Phase 1: Recommended sources, structured outputs, speed

| Story | Acceptance |
|---|---|
| I see the most authoritative studies first | A "Recommended" set of 5 (3 landmarks, 2 recent) from a separate OpenAlex impact query, scored per [ADR-0005](../adr/0005-recommendation-ranking.md); evidence label and impact band on each pick; never retracted; 7-day cache |
| I know why a paper is recommended | One-line Claude reason per pick, cached with the picks; a deterministic fallback label if AI is unavailable |
| The answer helps me go further | Model-generated follow-up questions and key findings (structured output) after the summary |
| Results appear fast | p95 time to first result < 300 ms warm, < 1.5 s cold, on a 50-query benchmark |
| Demo clicks are instant and free | The 8 landing examples are pre-warmed weekly by Vercel Cron (D42) |
| Filters are shareable | Filters and sort live in URL search params, not the store |
| Landing page is light | Marketing sections become Server Components; client JS on `/` drops by at least 40% |

- **Engineering:** RRF ranking with `RANKING_VERSION`; OpenAlex daily-usage counter with an 80% alert; Sentry, Vercel Analytics and Speed Insights; Playwright on previews.
- **Model check (D11):** run the 30-query side-by-side of Haiku 5.5 against Sonnet 5.5 and Opus 5.5 once (about $1.50). The product owner decides whether to switch; the set stays as a regression check.
- **Exit:** latency SLOs met; recommender unit tests cover bands, tie-breaks, quotas (≤ 2 reviews) and exclusions; adapter contract tests; Playwright search smoke test.

## Phase 2: Accounts, persistence, privacy, hardening

| Story | Acceptance |
|---|---|
| I can sign in without a password | Better Auth on Neon: Google, GitHub, ORCID, email magic link via Resend ([ADR-0002](../adr/0002-authentication.md)) |
| My library follows me across devices | Drizzle schema: `works`, `collections`, `saved_items`, `notes` ([ADR-0004](../adr/0004-data-model.md)) |
| I don't lose my local library | One-time merge on first sign-in: match on work id, merge collections by name, never delete (D36) |
| I can find past searches | Server-side history for signed-in users, 90-day retention, clear-history |
| Signing in is worth it | Signed-in quota (~20/day) replaces the anonymous one (~5/day); Turnstile skipped |
| I control my data | Delete account (cascade), export (JSON + BibTeX), privacy page stating retention (D37) |
| The owner can run the demo | `admin` role: quota overrides, bans, spend dashboard (D22) |
| The site resists XSS | Nonce-based CSP from `proxy.ts`; the theme script uses the nonce |

- **Engineering:** Neon branch per preview deploy; Drizzle migrations in CI; history retention job on Vercel Cron.
- **Exit:** auth e2e tests on a preview; ownership checks unit-tested on every library action; merge is idempotent (tested twice in a row); CSP report-only for 7 days with no violations before enforcing.

## Phase 3: Research workspace

- Citations in APA, MLA, Chicago and BibTeX (CSL via `citation-js`), plus BibTeX/RIS export.
- Notes per saved item.
- An in-app PDF reader (pdf.js) for open-access PDFs.
- "Related work" from OpenAlex `related_works` (D18).
- Chat grounded in a chosen collection, with `[n]` citations that link to sources.
- Optional passkeys and TOTP MFA (D21).

- **Exit:** every feature listed on the landing page exists; copy audit signed off.

## Phase 4: Polish and quality bar

Finish rolling the approved design system across every page, run a WCAG 2.2 AA audit and set up visual regression snapshots.

- **Exit:** axe reports 0 serious issues; Lighthouse ≥ 90 on performance and accessibility for `/`, `/search` and `/library`.

## Later (not in v1)

Deep-research agent (D6) · pgvector and an embeddings vendor for semantic library search (D18) · direct NCBI E-utilities adapter if PubMed coverage gaps show (D8) · own search index if the cold-latency target fails (D5) · OpenTelemetry · anything paid (OpenAlex Member plan, paid tiers).

## Risks

| Risk | Mitigation |
|---|---|
| The $5 AI credit runs out | Three-layer cap (D40); cache hits are free; the app degrades to results-only with a clear message |
| OpenAlex free key's $1/day budget is exhausted (requests per $1 unconfirmed) | 24 h search and 7-day recommended caches; daily counter with an 80% alert; calibrate in week one |
| arXiv asks clients to pace requests | Cache, per-source timeout, treat arXiv as optional in the stream |
| A free tier (Vercel, Neon, Upstash, Resend, Sentry) runs out | Limits recorded at setup ([03-architecture.md](03-architecture.md#free-tier-limits-to-confirm-at-account-setup)); degrade, never upgrade silently |
| Haiku summaries are too weak | 30-query side-by-side; the product owner decides on Sonnet |
| Hallucinated claims in summaries | Ground only in retrieved abstracts, require `[n]` citations, show sources beside the summary |
| Quota farming by rotating IPs or clearing cookies | Turnstile before the first anonymous AI call; app-wide daily cap bounds the worst case |
| Scope creep from aspirational copy | Copy may only describe shipped features (Phase 3 exit gate) |
