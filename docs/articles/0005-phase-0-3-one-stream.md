# 0005 · Phase 0.3: one streamed search

**PR:** [#5](https://github.com/chiduso-sh/academicel/pull/5), Phase 0, PR 0.3 (stacked on #4) · **Date:** 2026-12-05

## The problem

A search was one JSON response that waited for every source and then for the AI summary, so nothing showed until the slowest step finished (audit M1). The client set eight store fields by hand, never cancelled a superseded search, and swallowed errors into `console.error`. The response shape was the old `SearchResult`, not the `Work` contract the redesign renders from.

## What changes for you

- **`GET /api/search` streams NDJSON** (ADR-0003): one JSON event per line. Source statuses arrive as each source settles. An early results snapshot comes as soon as OpenAlex answers, then a final snapshot, then the summary, then `done`.
- **Results render before the summary.** In the smoke test, the skipped YouTube status arrived at 77 ms, OpenAlex's results at 1.9 s, and the summary after the final snapshot.
- **A new search cancels the old one.** Leaving the page or typing a new query aborts the request, and the server stops its upstream calls too.
- **Errors show on the page** instead of an empty list: "Search sources are unavailable…" when every source fails, or the validation message for bad input.
- **The templated follow-up questions and "related topics" are gone.** They were string templates around the query, not real suggestions. Model-generated follow-ups arrive in Phase 1 as their own event.

## Decisions and why

- **The contract lives in `src/types/search.ts`** as Zod schemas, shared by server and client. The client imports only the types, so Zod stays out of the browser bundle. The server tests parse every streamed line against the schema.
- **Only the search part of the store changed.** The store now folds events through a pure reducer, `reduceSearchEvent`. Your branch's larger store rewrite (collections without embedded items, ISO dates, sanitizing saved results) changes the library screens, so it goes with the redesign PR. The persisted shape is unchanged here, so no localStorage migration is needed yet.
- **The summary is still today's summarizer,** sent as a single `summary.delta`. Token streaming from Haiku, the spend guard and the summary cache are 0.4. A summary failure already becomes `summary.unavailable`, never `error` (D30).
- **`done` is always the last line,** even after an `error`, so the client always knows the stream ended cleanly.
- **The `Work` → `SearchResult` mapper moved to the client** (`src/lib/work-view.ts`), so today's cards keep working. The 2b redesign renders `Work` directly and deletes it.

## How it works

The server side is a `ReadableStream`: `searchEventStream` runs the search with two hooks, `onSource` and `onPartial`, and writes an event for each. It writes the final snapshot, then iterates the summarizer. Its `cancel()` aborts an `AbortController` that is merged with the request's signal, so a closed tab stops OpenAlex and arXiv mid-flight.

On the client, `streamSearch` reads the body through a buffered line splitter. A network chunk can end mid-line or mid-character, so a partial line waits for the next chunk. Each event goes to `applySearchEvent`, which is a `useReducer` dispatch in all but name. The page's `useEffect` owns one `AbortController` per query and aborts it in cleanup, the standard React pattern for cancelling a fetch when its inputs change.

## Tests

144 tests pass (31 new). They cover:

- **Stream:** event order, the early snapshot, summary after the final results, summary failure, no results, every source down, a thrown search, cache-hit flag, client cancel, and no query text in logs.
- **Reader:** lines split across chunks, a multi-byte character split between reads, malformed lines.
- **Client and reducer:** the client's error handling, and every reducer transition, including unknown event types.

Verified with curl against `next start` and in the browser.

## Not in this PR

- Haiku token streaming, spend guard, summary cache, demo badge (0.4).
- `recommended`, `findings`, `followups` events (Phase 1).
- The workspace store rewrite and the 2b UI (redesign).
- Stale copy and dead links (0.5).
