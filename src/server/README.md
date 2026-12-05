# `src/server`

Server-only code, grouped by feature ([ADR index](../../docs/adr/README.md), decision D20).

```
search/    sources, fan-out, de-duplication, ranking, recommendations (Phase 0.2+)
ai/        Claude client, prompts, spend guard (Phase 0.4)
library/   works, collections, saved items, notes, history (Phase 2)
auth/      Better Auth, roles, ownership checks (Phase 2)
shared/    env, logger, Redis, request wrapper, validation helpers
```

Rules:

- Every module starts with `import "server-only"`, so importing it from a Client Component fails the build.
- Route handlers in `src/app` stay thin: parse input with a schema from here, call one feature function, return the response. They never call an external API or the database directly.
- Input from outside (request bodies, query strings, env vars, external API responses) is parsed with Zod before use (D25).
- Logs go through `shared/logger`, never `console.*`, and never include query text or chat messages (D17).
- Tests sit next to the code as `*.test.ts` and run with `npm test`.
