# 01 · Audit: vulnerabilities, mishaps, dead code

**SDLC phase:** Analysis · **Date:** 2026-12-05 · **Baseline:** `c432e2b` plus the uncommitted dependency additions on `master`

Evidence came from `eslint .` (7 errors, 35 warnings), `npm audit --omit=dev` (9 advisories: 1 critical, 7 high, 1 moderate), `tsc --noEmit` (clean), and a line-by-line read of every file under `src/`.

Each finding lists the recommended change and the phase in [02-plan.md](02-plan.md) that owns it. Nothing here has been applied to `master` yet.

## Security

| ID | Sev | Finding | Where | Recommended change |
|---|---|---|---|---|
| S1 | Critical | `next@16.2.6` is in the range of GHSA-6gpp-xcg3-4w24 (middleware/proxy bypass) and pulls in vulnerable `sharp` (libvips/libheif/librsvg CVEs) and `postcss`. | `package.json` | P0: upgrade to `next@16.5.x` |
| S2 | High | `axios` is installed but never imported. It carries ~20 advisories (prototype pollution, header injection, proxy bypass) plus vulnerable `follow-redirects` and `form-data`. | `package.json` | P0: remove it |
| S3 | High | Both LLM endpoints are public, with no auth and no rate limit. Any script can loop `/api/search` or `/api/ai/chat` and spend the Anthropic budget (a cost DoS). | `src/app/api/**` | P0: Upstash rate limits, per-identity AI quotas, app-wide daily cap and Turnstile ([ADR-0006](../adr/0006-quotas-spend-cap-abuse.md)). Supersedes the per-instance limiter on the branch |
| S4 | High | Request input is unbounded. `q`, `message` and `history` have no size or count caps, and history roles are not checked, so a client can forge `assistant` turns or post megabytes of text. | `api/ai/chat/route.ts:10`, `api/search/route.ts:9` | P0: add a validation module with caps and role checks |
| S5 | Medium | XSS through `javascript:` URLs. `url`, `pdfUrl` and `thumbnailUrl` come from third-party APIs and go straight into `href`/`src`. Saved results persist to localStorage and render again on the dashboard, which makes it a stored XSS. | `ResultCard.tsx`, `dashboard/page.tsx` | P0: add `safeUrl()` (http/https only) and apply it at ingest and at render |
| S6 | Medium | Prompt injection. The user query and third-party abstracts were pasted into the instruction text. | `lib/api/ai.ts:18` | P0: move instructions to the system prompt, wrap untrusted text in delimited tags and label it as data |
| S7 | Medium | A malformed JSON body made `request.json()` throw, so the route returned an unhandled 500. | `api/ai/chat/route.ts:9` | P0 |
| S8 | Medium | Outbound fetches had no timeout, so one slow upstream held the function until `maxDuration` (cost and latency). | `lib/api/search.ts` | P0: `AbortSignal.timeout` on each source |
| S9 | Low | No security headers (nosniff, frame-ancestors, referrer, permissions). | `next.config.ts` | P0: add headers. P2: nonce-based CSP via `proxy.ts` (Phase 2) |
| S10 | Low | When the API key was set but the call failed, the code quietly returned canned mock "research" as if it were AI output. | `lib/api/ai.ts:48,105` | P0: show errors to the user; allow mock output only with no key, labelled as demo |
| S11 | Low | `.env.example` listed secrets for services that are not integrated (Clerk, OpenAI, Tavily, Postgres). | `.env.example` | P0 |

## Mishaps (bugs, UX and integrity)

| ID | Finding | Recommended change |
|---|---|---|
| M1 | **Slow search.** The three sources were fetched one after another, then the response waited for the LLM summary, so nothing showed for 3–10 s. | P0: fan out in parallel, return results first, stream the summary from its own endpoint |
| M2 | The client SSE parser split on chunk boundaries, which dropped or garbled tokens whenever a JSON line spanned two reads. `[DONE]` broke only the inner loop. | P0: buffered SSE parser with unit tests; use the Anthropic SDK stream on the server |
| M3 | The first save with no collections went to collection id `"default"` (stale closure), leaving an orphaned resource. | P0: make `createCollection` return its id |
| M4 | `Collection.items` duplicated `savedResources`, and `unsaveResource` never updated it, so the counts drifted. | P0: derive counts from `savedResources`; add a persist migration (v1) |
| M5 | The "saved" state lived in each card's local state, so a result could be saved twice and the icon reset on re-render. | P0: derive from the store and de-duplicate by URL |
| M6 | Every search, follow-up or topic click did a full page reload (`window.location.href`). | P0: use `router.push` |
| M7 | The sort chips (Most Recent / Most Cited / Quick Reads) did nothing. | P0 |
| M8 | Tailwind v4 `dark:` utilities followed the OS media query, not the `.dark` class. The theme toggle also mishandled `"system"`. | P0: add `@custom-variant dark` and a toggle that handles `system` |
| M9 | **Fabricated content.** Testimonials were attributed to named people at real institutions (MIT CSAIL, DeepMind, NOAA, Oxford). The hero and CTA show invented numbers ("2.4M+ active researchers", "98% search accuracy") and compliance claims ("SOC 2 Type II", "99.9% uptime SLA", "GDPR compliant"). The footer shows a permanent "All systems operational" light. Mock results carried fake DOIs, random arXiv ids and a Rick-roll video. In production, a fake YouTube result was injected next to real results whenever no YouTube key was set. | P0: remove testimonials, fake stats, fake compliance badges and fake identifiers; label demo data; drop mock YouTube |
| M10 | Marketing copy promises features that don't exist: CrossRef/PubMed search, vector semantic search, a multi-format citation generator, PDF annotation, team workspaces, paid plans and signup. | P0: correct source lists. Later: copy rewrite in the design brief |
| M11 | About 20 dead links (footer, `/blog`, `/signup`, `github.com`), a ⌘K hint with no handler, and "Sign in" that only opened the dashboard (there is no auth). | P0 |
| M12 | ESLint: 7 errors (`any`, setState in an effect, empty interface) and 35 warnings. | P0: reach 0 lint problems |
| M13 | arXiv XML entities were not decoded (`&amp;` in titles). There was no de-duplication across arXiv and Semantic Scholar, and random ids per request broke React keys and saved state. | P0: stable ids; de-duplicate by DOI, arXiv id, title |
| M14 | Chat sent empty or failed assistant turns back as history, which caused an API 400 and then a silent mock reply. | P0 |
| M15 | Accessibility: icon-only buttons had no labels, card actions appeared on hover only (unreachable by keyboard and touch), and the 380 px chat overflowed small screens. | P0: labels, focus-visible reveal, responsive chat width. Later: design brief |
| M16 | No tests and no CI. | P0: add a Vitest suite and a GitHub Actions workflow |
| M17 | One global store held search, chat, workspace and UI state together. `Date` objects came back from localStorage as strings. | P0: ISO strings, drop dead UI state. Later: split stores, server persistence (Phase 2) |
| M18 | The README described features and an architecture that don't exist. | P0 |

## Dead code to remove (P0)

- **Dependencies (15):** `axios`, `@tanstack/react-query`, `cmdk`, `next-themes`, `react-hot-toast`, and `@radix-ui/react-{dialog,dropdown-menu,label,popover,progress,select,slot,switch,tabs,tooltip}`.
- **UI primitives never imported:** `components/ui/{card,tabs,tooltip}.tsx`.
- **Utilities:** `slugify`, `estimateReadingTime`, `extractDomain`, `sleep`, `sourceTypeColors`, `sourceTypeIcons`.
- **Types:** `SearchQuery`, `UserProfile`, `StudyCard`, `CitationFormat`, `Testimonial`.
- **Store fields:** `sidebarOpen`, `commandPaletteOpen`, `isLoading`/`isStreaming` setters that were never wired, and the unused `get`.
- **Files:** `tailwind.config.ts` (Tailwind v4 reads its config from CSS) and `TestimonialsSection.tsx` (fabricated content).
- **About 40 unused imports and variables**, including the typing-animation state in `HeroSection` that was never read.
