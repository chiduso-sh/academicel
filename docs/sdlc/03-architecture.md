# 03 · System design: current → target

**SDLC phase:** Design · **Updated:** 2026-12-05, to match the [decision register](00-decisions.md) (D1–D47) · Phases refer to [02-plan.md](02-plan.md) · Costly decisions have ADRs in [`docs/adr/`](../adr/README.md).

**Shape of the system:** a $0-budget portfolio demo (D1, D39). One Next.js app on Vercel Hobby, with Neon Postgres, Upstash Redis and Claude Haiku 5.5. It is built to scale to about 1k DAU without a rewrite, but nothing paid is switched on to get there. Every paid call sits behind a hard cap (D40).

## Before Phase 0 (`master` today)

```mermaid
flowchart LR
  B[Browser<br/>Zustand god-store + localStorage] -- "GET /api/search" --> S[Route handler]
  S -- sequential --> AX[arXiv] --> SS[Semantic Scholar] --> YT[YouTube or mock]
  S -- "blocks until done" --> C[Claude: summary]
  S -- "one JSON blob (3-10 s)" --> B
  B -- "POST /api/ai/chat (unbounded)" --> CH[Route handler] --> C2[Claude stream]
```

**Problems:** two serial waits (three sources one after another, then the summary); no validation or rate limit on paid endpoints; mock data mixed into real results; every page is a client component; Semantic Scholar's licence forbids repackaging its data (D9).

The uncommitted branch `chore/audit-hardening-cleanup` holds a partial fix: parallel fan-out, `safeUrl`, a buffered SSE parser, store migration, copy cleanup and the Next 16.5 upgrade. It does not build. Phase 0 reuses those pieces on the structure below (D38).

## Target

```mermaid
flowchart TB
  subgraph Client["Browser"]
    PG1["(marketing) / : Server Components"]
    PG2["(app) /search · /library · /item · /account"]
    ST["Zustand: UI state + anonymous library (localStorage)"]
  end
  subgraph Next["Next.js on Vercel (Node.js functions)"]
    PX["proxy.ts<br/>request id · CSP nonce · session gate"]
    RT["Thin route handlers / server actions<br/>Zod-parse input → call a server feature"]
    subgraph Server["src/server/* (feature folders behind interfaces)"]
      SE["search/<br/>orchestrator · adapters · dedupe · rank · recommend"]
      AI["ai/<br/>prompts · Claude client · spend guard"]
      LI["library/<br/>works · collections · items · notes · history"]
      AU["auth/<br/>Better Auth · roles · ownership"]
    end
    CR["Vercel Cron<br/>pre-warm examples (weekly) · history retention"]
  end
  subgraph Data["Free-tier data"]
    RD[("Upstash Redis<br/>caches · rate limits · quotas · daily AI cap")]
    PGDB[("Neon Postgres via Drizzle<br/>auth tables · works · library · history")]
  end
  subgraph Ext["External APIs"]
    OA[OpenAlex<br/>primary, free key]
    AX2[arXiv]
    YT2[YouTube<br/>only with key]
    CL[Claude Haiku 5.5<br/>$5 prepaid, no auto-reload]
    TS[Cloudflare Turnstile]
    RS[Resend<br/>magic links]
  end
  PG2 --> PX --> RT
  RT --> SE & AI & LI & AU
  SE --> RD
  SE --> OA & AX2 & YT2
  AI --> RD
  AI --> CL
  AI -.-> TS
  LI --> PGDB
  AU --> PGDB
  AU --> RS
  CR --> SE & AI & LI
```

Observability (Sentry, Vercel Analytics and Speed Insights, JSON logs) hangs off every route and is left out of the diagram.

### Code layout (D20)

```
src/
  app/                 pages and route handlers only: parse → call src/server → respond
  server/
    search/            SourceAdapter interface, openalex/, arxiv/, youtube/, orchestrator, dedupe, rank, recommend
    ai/                Claude client, prompts (PROMPT_VERSION), spend guard, summary + chat
    library/           Drizzle repositories for works, collections, saved items, notes, history
    auth/              Better Auth config, session helpers, role and ownership checks
    shared/            env (Zod), redis, logger, cache keys, errors
  lib/                 client-safe utilities (safeUrl, NDJSON reader, formatting)
  components/  store/  types/
```

Rules: a route handler never calls an external API or the database directly. `src/server/**` is never imported from a client component (enforced with `import "server-only"`). Each feature exposes one interface, so adapters and repositories can be swapped and faked in tests.

### Components and contracts

| Component | Responsibility | Contract |
|---|---|---|
| `SourceAdapter` | Query one provider, Zod-parse its response, map it to `Work`. Owns timeout and retry. | `search(q, filters, signal) → Work[]` |
| Search orchestrator | Check the cache, fan out with `Promise.allSettled`, normalize, de-duplicate, rank, write the cache, emit per-source status. | Writes events to the NDJSON stream ([ADR-0003](../adr/0003-streamed-search-contract.md)) |
| Recommender | Run the separate OpenAlex impact query, score deterministically, pick 5 ([ADR-0005](../adr/0005-recommendation-ranking.md)). | `recommend(q, filters) → RecommendedWork[]` |
| AI service | Build grounded prompts (instructions in the system prompt, untrusted text in tags), stream text, log tokens and cost. Asks the spend guard before every call. | `streamSummary(q, works)`, `streamChat(history, scope)`, `explainPicks(q, picks)` |
| Spend guard | Check Turnstile (anonymous), per-user quota, app-wide daily cap. Returns `allowed` or a reason and reset time ([ADR-0006](../adr/0006-quotas-spend-cap-abuse.md)). | `authorizeAiCall(identity) → Allowed \| Denied{reason, resetAt}` |
| Library | CRUD for collections, saved items, notes, history, scoped to the session user; upsert into `works` ([ADR-0004](../adr/0004-data-model.md)). | Server actions |
| Auth | Better Auth on Neon: OAuth (Google, GitHub, ORCID), magic link, sessions, `admin` role ([ADR-0002](../adr/0002-authentication.md)). | `getSession()`, `requireUser()`, `requireAdmin()` |
| `proxy.ts` | Request id, CSP nonce (Phase 2), cheap session-cookie gate for `/account` and `/admin`. Real authorization stays in `src/server`. | Next 16 proxy, Node.js runtime (no `runtime` option) |

## Search request flow (one streamed endpoint, D14)

```mermaid
sequenceDiagram
  participant U as Browser
  participant R as GET /api/search (NDJSON)
  participant C as Redis
  participant S as Sources
  participant G as Spend guard
  participant L as Claude Haiku
  U->>R: ?q=&type=&sort= (Zod, 30/min per IP)
  R->>C: search cache (24 h) · recommended cache (7 d)
  par fan-out, per-source timeout
    R->>S: OpenAlex search
    R->>S: arXiv
    R->>S: YouTube (only with key)
    R->>S: OpenAlex impact query (recommended)
  end
  R-->>U: source:done (per source) · results (snapshot)
  R-->>U: recommended (picks, then with reasons)
  R->>C: summary cache (query, top-5 ids, model, PROMPT_VERSION)
  alt cache hit
    R-->>U: summary.delta (replayed) · followups
  else miss and guard allows
    R->>G: authorizeAiCall
    R->>L: messages.stream (top-5 abstracts as tagged data)
    L-->>R: text
    R-->>U: summary.delta … followups
  else denied or Claude down
    R-->>U: summary.unavailable {reason, resetAt}
  end
  R-->>U: done
```

- Results and recommended sources never wait on Claude. If Claude is down, over budget or the user is over quota, everything except the summary still renders (D30).
- The summary starts only after the final `results` snapshot, so the top-5 ids in its cache key are stable.
- Chat is a separate streamed POST (`/api/ai/chat`), grounded in the current results' abstracts or a chosen collection, with `[n]` citations and no mid-chat search (D19).

## Information retrieval

1. **Normalize the query.** NFKC, lowercase, collapse whitespace. Filters (type, year range, minimum citations, sort) join the cache key with `RANKING_VERSION`.
2. **Fan out** (D5, D9). OpenAlex is the primary source; arXiv adds preprints; YouTube adds lectures only when `YOUTUBE_API_KEY` is set. A failed source is reported in `source:done`, never fatal. PubMed works arrive through OpenAlex with PMID links (D8).
3. **De-duplicate.** DOI first, then OpenAlex id, then arXiv id, then normalized title. Merge fields, preferring the record with an open PDF and a citation count.
4. **Rank.** Reciprocal-rank fusion across sources (k = 60), with a mild recency and log(citations) boost. Weights live in config, versioned by `RANKING_VERSION`.
5. **Recommend** (D7, D15, D28, D31, D32). A separate OpenAlex query sorted by impact feeds the deterministic recommender: impact bands (top 1% / top 10% / rest), evidence-level tie-breaker, 3 landmarks + 2 recent, retracted excluded, abstract required. Claude only writes a one-line reason per pick.
6. **Ground.** The top 5 abstracts go to the summarizer. Every claim must cite `[n]`, and the UI links each `[n]` to its card.
7. **Related work** uses OpenAlex `related_works` (D18). No embeddings or pgvector in v1.

## Caching (D10, D33, D42)

| Cache | Key | TTL |
|---|---|---|
| Search results | `search:v{version}:{sha256(normalized q)}`, plus a filters hash once filters exist (D49) | 24 h, only when no source failed |
| Recommended picks + reasons | `rec:v{RANKING_VERSION}:p{PROMPT_VERSION}:{normalized q}:{filters hash}` | 7 days |
| Summary + follow-ups | `sum:p{PROMPT_VERSION}:{model}:{normalized q}:{top-5 ids in order}` | 24 h |
| Landing examples | Same keys, written by a weekly Vercel Cron job for the 8 example prompts | refreshed weekly |

OpenAlex calls are counted in Redis per UTC day; a log alert fires at 80% of the free key's $1/day budget (D10). How many requests $1 buys is not yet confirmed, so the counter's threshold is calibrated from OpenAlex's usage data in the first week.

## Spend control (D11, D12, D34, D35, D40, D43, D44)

```mermaid
flowchart LR
  Q[AI request] --> T{Anonymous and first AI call this session?}
  T -- yes --> TS[Turnstile check] --> U
  T -- no --> U{Per-user quota<br/>anon ~5/day · signed-in ~20/day}
  U -- over --> F[summary.unavailable]
  U -- ok --> D{App-wide daily cap<br/>~150 answers/day}
  D -- over --> F
  D -- ok --> C[Claude Haiku 5.5]
  C -- "402 / credit exhausted / 5xx" --> F
```

- **Layer 1:** $5 prepaid Anthropic credit, auto-reload off. The provider refuses calls once it is spent; the app treats that as `summary.unavailable`.
- **Layer 2:** an app-wide daily counter in Redis (about 150 answers per UTC day). At Haiku's ~$0.0008 per summary that is roughly $0.12/day, so the $5 lasts well over a month of full use; chat turns cost more and are counted the same way.
- **Layer 3:** per-identity quotas with `@upstash/ratelimit` (sliding window), keyed by user id, then signed cookie id, then IP.
- Cache hits (including the pre-warmed landing examples) cost nothing and do not count against quotas.
- The model comes from `ANTHROPIC_MODEL` (default `claude-haiku-5-5`). Changing it is a config change, never an automatic cost downgrade. Visitors cannot supply their own keys (D43).
- The UI shows a "Demo · daily AI limit" badge and says which limit was hit and when it resets (D44).

## Data (D16–D18, D24)

Neon Postgres through Drizzle on Neon's serverless driver. Better Auth owns `user`, `session`, `account`, `verification`. The app owns `works` (canonical, keyed by OpenAlex id or DOI), `collections`, `saved_items`, `notes` and `search_history` (signed-in only, 90-day retention). Full schema in [ADR-0004](../adr/0004-data-model.md).

Anonymous users keep the existing localStorage library. On first sign-in it is merged once into Postgres (D36).

## Performance budget

| Metric | Target |
|---|---|
| Time to first result, warm cache | < 300 ms p95 |
| Time to first result, cold | < 1.5 s p95 (if missed after Phase 1 tuning, revisit an own index, D5) |
| Summary time to first token | < 1.5 s after the final `results` |
| Landing example click (pre-warmed) | full answer < 1 s |
| `/` client JS | < 120 kB gzipped |
| `/search` INP | < 200 ms |

## Security model

- **Zod at every boundary** (D25): request input, env vars at startup (the app refuses to boot on a bad env), and every external API response.
- Every external URL goes through `safeUrl()` (http/https only) at ingest and at render.
- Untrusted text (queries, abstracts, notes) never sits in the instruction channel of a prompt; it is wrapped in tags and labelled as data.
- Ownership checks live in `src/server` on every library read and write, not only in `proxy.ts`. `admin` actions require the admin role (D22).
- Searches are rate-limited (about 30/min per IP); AI calls go through the spend guard.
- Security headers in `next.config.ts` now; nonce-based CSP from `proxy.ts` in Phase 2. CI fails on high or critical production advisories.
- Privacy (D17): no query text in logs or analytics; anonymous queries only as aggregate counts.

## Observability (D26)

Sentry for errors, Vercel Analytics and Speed Insights, and one structured JSON log line per request: request id, route, per-source latency and status, cache hit or miss per layer, tokens in and out, estimated cost, spend-guard decision. No query text. No OpenTelemetry yet.

## Environments (D29)

| Env | Deploys from | Postgres | Redis |
|---|---|---|---|
| Local | `npm run dev` | Neon dev branch | Upstash dev database |
| Preview | every PR | its own Neon branch | Upstash dev database |
| Production | `master` | Neon main branch | Upstash prod database |

Feature flags come from env vars (or Vercel Edge Config if a flag needs to flip without a redeploy).

## Free-tier limits to confirm at account setup

These were not verified in the design session. Check each against the provider's current pricing page when the account is created, and record the numbers here.

| Service | What to check | Why it matters |
|---|---|---|
| Vercel Hobby | Function max duration, Cron frequency and job count, non-commercial terms | The search stream holds a function open; pre-warm and retention jobs use Cron |
| Neon free | Branch count, storage, compute hours | One branch per preview deploy |
| Upstash free | Commands per month or day | About 5–8 commands per search (rate limit, 2–3 cache reads, writes on a miss) |
| OpenAlex free key | Requests per $1/day | Sets the 80% alert threshold |
| Resend free | Emails per day and month | Magic-link sign-in |
| Sentry free | Errors per month | Sampling rate |
