# 0003 · One streamed NDJSON search endpoint

**Status:** Accepted · **Date:** 2026-12-05 · **Decisions:** D14, D30, D33, D45

## Context

Today a search waits for every source and then for the LLM summary before returning one JSON blob (3–10 s). The uncommitted branch split this into two calls (`/api/search`, then `/api/ai/summary` over SSE), which shows results sooner but needs two round trips, sends the top sources back from the client, and makes the summary cache key depend on what the client posts.

## Decision

`GET /api/search?q=&type=&sort=&…` returns one `application/x-ndjson` stream: one JSON object per line, each with a `type`.

| Event | When | Payload |
|---|---|---|
| `source:done` | Each adapter settles | `source`, `status` (`ok` / `failed` / `skipped`), `count`, `ms` |
| `results` | After the primary source, and again when all sources settle or time out | Full ranked, de-duplicated snapshot; `final: boolean`. The client replaces, never appends |
| `recommended` | When picks are ready, and again once reasons are ready | Full snapshot of up to 5 `RecommendedWork` |
| `summary.delta` | Summary text chunks (live or replayed from cache) | `text` |
| `summary.unavailable` | Instead of a summary when quota, daily cap or Claude prevents it | `reason`, `resetAt?` |
| `findings` | After the summary (Phase 1) | Key findings with `[n]` citations |
| `followups` | After the summary (Phase 1) | 3–5 questions |
| `error` | A fatal error before `done` | `message` (no internals) |
| `done` | Always last | Which caches hit |

**Rules:**

- The summary starts only after `results` with `final: true`, so the top-5 ids are stable.
- Summary cache key: `(normalized query, ordered top-5 ids, model, PROMPT_VERSION)`, 24 h. A hit replays as `summary.delta` without calling Claude or counting against quotas.
- Search cache 24 h, recommended 7 days; `RANKING_VERSION` / `PROMPT_VERSION` in every key (D33).
- A failure in Claude never turns into `error`: results and recommended always arrive, and the summary slot gets `summary.unavailable` (D30).
- The client parses with a buffered line reader (the branch's SSE parser refit to NDJSON) and aborts the request on a new search or unmount.
- Chat stays a separate streamed `POST /api/ai/chat`, because it is a conversation, not part of a search.

`summary.unavailable`, `findings` and `error` were added to D14's original list during this design pass and confirmed as D45: the first two implement D30 and D6; `error` closes the stream cleanly.

## Alternatives considered

| Option | Why not |
|---|---|
| Two calls (search, then summary) | Extra round trip; client re-posts sources; easier to abuse the summary endpoint with crafted sources |
| SSE (`text/event-stream`) | Works, but GET-only `EventSource` has no abort or custom headers; we read with `fetch` either way, and NDJSON is simpler to produce and test |
| Server-sent React (RSC streaming / Suspense) | Ties the contract to React; harder to test and to reuse from other clients |
| WebSockets | Long-lived connections fit Vercel functions poorly; one-way streaming is enough |
| Append-only `results` events | Ranking can reorder as sources arrive; snapshots keep the client simple |

## Consequences

- One function stays open until the summary finishes. Its duration must fit the Vercel Hobby limit (confirm at setup); per-source timeouts and a summary `max_tokens` cap keep it bounded.
- The results list can reorder once when slower sources arrive. The design must handle that calmly (stable keys, no big jumps).
- The event union is the contract between server and UI: it lives in `src/types`, is Zod-validated in tests, and the design brief renders from it.
- Contract changes add new event types rather than changing existing ones, so older clients ignore what they do not know.
