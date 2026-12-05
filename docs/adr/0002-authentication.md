# 0002 · Authentication with self-hosted Better Auth

**Status:** Accepted · **Date:** 2026-12-05 · **Decisions:** D4, D13, D21, D22, D23, D36

## Context

Search and AI work without an account (D4). Signing in adds cross-device library sync, server-side history and a higher AI quota. The project is free to run (D39), should use well-known technology that reads well on a CV, and must handle identity securely without storing passwords.

Researchers commonly have an ORCID iD, so ORCID sign-in is a natural fit for the audience.

## Decision

1. **Better Auth**, self-hosted, with its tables in Neon Postgres through the Drizzle adapter ([ADR-0004](0004-data-model.md)).
2. **Passwordless only:** Google, GitHub and ORCID (OAuth / OIDC), plus email magic links sent through Resend. Passkeys and TOTP MFA are optional extras (Phase 3).
3. **Roles:** `user` and `admin` via Better Auth's admin plugin. Admin can override quotas, ban users and view the spend dashboard.
4. **Authorization lives in `src/server`.** Every library read and write checks that the row belongs to the session user. `proxy.ts` only does a cheap redirect for `/account` and `/admin` when there is no session cookie; it is never the security boundary.
5. **Anonymous users are not Better Auth users.** They keep the localStorage library and get a signed httpOnly cookie id for quotas ([ADR-0006](0006-quotas-spend-cap-abuse.md)). We do not use the Better Auth anonymous plugin.
6. **One-time merge on first sign-in** (D36): the client sends its local library once; the server upserts each item into `works` by canonical id, merges collections by name, never deletes, and sets `user.localImportDoneAt` so it never runs twice.

## Alternatives considered

| Option | Why not |
|---|---|
| Auth.js (NextAuth) | Its site says it is now part of Better Auth and points new projects there |
| Clerk | Hosted; MFA and passkeys only on the $25/mo Pro plan; less to show on a CV |
| Auth0 | Free to 25k MAU, but hosted, heavier to integrate, and vendor lock-in for a small app |
| Passwords | Storing and resetting passwords adds risk and work with no benefit for this audience |
| Better Auth anonymous plugin | Creates database users for every visitor; localStorage plus a signed cookie is enough |

## Consequences

- We own session security: secret rotation, cookie flags, CSRF protection (Better Auth defaults) and keeping the library up to date. Dependabot and `npm audit` in CI cover the last one.
- Four providers to configure, each with its own client id and secret per environment. Preview deploys need callback URLs that work on Vercel preview domains, or OAuth is tested on a fixed staging alias only.
- Magic links depend on Resend's free tier; if it runs out, OAuth still works.
- ORCID gives a verifiable researcher identity, which could later unlock author-specific features.
- Better Auth's homepage says it is joining Vercel; the library is MIT-licensed and self-hosted, so that does not change our hosting or data ownership.
