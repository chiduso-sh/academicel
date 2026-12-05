# 0003 · Phase 0.1: the server foundation

**PR:** [#3](https://github.com/chiduso-sh/academicel/pull/3), Phase 0, PR 0.1 · **Date:** 2026-12-05

## The problem

The rest of Phase 0 (OpenAlex, the streamed search, AI with spend caps) needs somewhere to live and some basic guarantees first. Before this PR there was no `src/server` layer, no checked config, no tests and no CI. Public API routes trusted whatever a caller sent (audit S4), and a malformed JSON body crashed the chat route with a 500 (S7). Logs were bare `console.error` calls. `next@16.2.6` carried a critical advisory (S1).

## What changes for you

- **`src/server/`** exists, with the folder rules from D20 written down in `src/server/README.md`.
- **The server refuses to boot on a bad env.** For example, setting only half of the Upstash pair stops `next start` with a message that names the variable but never shows its value.
- **Both API routes validate input with Zod.** Queries are capped at 300 characters. Chat messages are capped at 4,000 characters and keep the last 20 turns. Forged `system` turns and empty replies are dropped. Bad JSON gets a 400.
- **One JSON log line per request,** with a request id that's also returned in the `x-request-id` header. No query text or chat messages ever reach a log.
- **CI on every PR:** lint, typecheck, unit tests, build and `npm audit`.
- **Next 16.5.0.** `npm audit` reports 0 vulnerabilities.

## Decisions and why

- **Every key is optional for now.** You haven't created the Upstash or OpenAlex accounts yet, so requiring them would break preview deploys. Each later PR makes a key required once its feature depends on it.
- **The env is checked in `src/instrumentation.ts`, not at build time.** Next calls `register()` once when a server starts, so CI builds don't need secrets, while a misconfigured deploy fails at its first boot.
- **The logger redacts by key name** (`q`, `query`, `message`, `prompt`, `token`…). That makes privacy rule D17 a property of the logger rather than something every caller has to remember.
- **The 7 lint errors are fixed here; the 36 warnings wait for PR 0.5.** Errors would block CI. The warnings are mostly unused imports in code that 0.2 to 0.5 rewrite.
- **The old routes get validation now,** even though 0.3 replaces them. Closing S4 and S7 today costs a few lines.

## How it works

`withRequest(route, handler)` wraps a route handler the way a React error boundary wraps a component tree. The handler gets a `{ requestId, log, annotate }` scope. If it throws, the wrapper returns a generic 500 instead of leaking the error. Either way it writes one summary line at the end, including anything the handler passed to `annotate()`, such as result counts.

Input parsing works like a form library's schema validation: `parseChatBody(body)` returns `{ ok: true, value }` or `{ ok: false, error }`, and the error is a short message that's safe to show the user.

## Tests

- 36 Vitest unit tests cover the env schema, logger redaction, the request wrapper, the Redis factory, and the search and chat schemas.
- Locally, lint (0 errors), typecheck, tests, build and audit all pass.
- Smoke test against `next start`:
  - blank, oversized and malformed inputs return 400
  - a forged `system` turn is dropped and the request still succeeds
  - log lines carry no query text
  - a half-set Upstash pair stops the boot.

## Not in this PR

- OpenAlex, the adapters and the cache (0.2).
- The NDJSON stream (0.3).
- Spend caps, Turnstile and the switch to Haiku 5.5 (0.4). `src/lib/api/ai.ts` still calls the old model through `fetch`.
- Lint warnings and dead code (0.5).
