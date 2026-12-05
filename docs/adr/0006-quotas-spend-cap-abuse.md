# 0006 · Quotas, hard spend cap and abuse protection

**Status:** Accepted · **Date:** 2026-12-05 · **Decisions:** D3, D11, D12, D34, D35, D40, D42, D43, D44, D47

## Context

Search and AI are public and anonymous (D4). The audit found that any script could loop the AI endpoints and spend the Anthropic budget (S3). The project has a $0 infrastructure budget and $5 of prepaid AI credit (D39, D40), so a bug or an abuser must never cause more spend than that.

## Decision

**Meter AI only.** Summaries and chat turns count against the user's quota and the daily cap; recommendation reasons count against the daily cap only (D46). Searches are rate-limited (about 30/min per IP) but not metered.

**Three layers, all hard:**

| Layer | Mechanism | On hit |
|---|---|---|
| 1. Provider | $5 Anthropic prepaid credit, auto-reload off | API refuses → `summary.unavailable` (`ai_down`) |
| 2. App-wide | Redis counter per UTC day, about 150 AI answers | `summary.unavailable` (`daily_cap`), resets 00:00 UTC |
| 3. Per identity | `@upstash/ratelimit` sliding window: anonymous ~5/day, signed-in ~20/day | `summary.unavailable` (`user_quota`) with `resetAt` |

Every AI call goes through one function, `authorizeAiCall(identity)`, in `src/server/ai`. No other code path may call Claude. It **fails closed** (D47): if Redis cannot be reached, the call is denied with `ai_down`.

**Identity key**, in order: signed-in user id → signed httpOnly cookie id (HMAC, set on first visit) → IP. The cookie is cheap to clear, so layer 2 bounds the worst case regardless.

**Turnstile:** an invisible Cloudflare Turnstile check before an anonymous user's first AI call per session; the server verifies the token before the call. Signed-in users skip it.

**Model:** `claude-haiku-5-5` by default, read from `ANTHROPIC_MODEL`. Rough cost per summary: Haiku ~$0.0008, Sonnet ~$0.016, Opus ~$0.032. The 30-query side-by-side runs once (about $1.50) and the product owner decides whether to switch. The app never downgrades a model automatically to save cost.

**Free paths:** cache hits (search, summary, recommended, and the 8 landing examples pre-warmed weekly by Vercel Cron) cost nothing and are not counted.

**No bring-your-own key** (D43): accepting visitors' API keys would make us custodians of their secrets.

**Honesty in the UI** (D44): a "Demo · daily AI limit" badge, remaining answers near the chat composer, and messages that name the limit and its reset time.

## Alternatives considered

| Option | Why not |
|---|---|
| In-memory limiter (current branch) | Per serverless instance, so limits multiply with instances and reset on cold start |
| Rate limit only, no daily cap | Many identities can still exhaust the credit in one day |
| Meter searches too | Searches cost nothing in AI; rate limits cover upstream fairness |
| Login required for AI | Kills the demo for recruiters and visitors; the caps make anonymous use safe |
| CAPTCHA on every request | Hurts UX; one invisible check per session is enough with the other layers |
| Spend-based cap from token usage | More precise, but needs live pricing; a count cap is simpler and the $5 credit is the true backstop |

## Consequences

- Worst-case AI spend is bounded by the $5 credit; expected spend at the daily cap is about $0.12/day with Haiku.
- The quota numbers (5, 20, 150) are config values; they can be tuned without code changes. If the model changes to Sonnet, the daily cap must drop about 20× to keep the same spend.
- Turnstile needs a free Cloudflare account and a site key per environment.
- Upstash commands rise with each AI call (ratelimit plus counter); this counts toward its free tier (confirm at setup).
- Admins can override a user's quota or ban them from the admin page (D22).
- The spend guard is the most security-relevant unit in the app: it gets exhaustive unit tests (each layer, each identity type, Redis failure → deny).
