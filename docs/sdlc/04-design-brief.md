# 04 · Design brief for Claude Design

**Updated:** 2026-12-05, to match the [decision register](00-decisions.md).
**Product:** Academicel, an AI research assistant that searches scholarly sources, recommends the most authoritative studies, and writes a grounded, cited summary.
**Ask:** Redesign the product UI as a coherent design system with page templates. Optimize for speed of comprehension and trust, not decoration.
**Context:** a free portfolio demo with a small daily AI allowance (D39–D44). The design must make limits feel honest, not broken.
**Engineering context:** Next.js 16 App Router, React 19, Tailwind CSS v4 (tokens in CSS `@theme`), Radix primitives, lucide icons, framer-motion. Light and dark themes.

## 1. Users and jobs

| Persona | Job to be done | What they need from the UI |
|---|---|---|
| Graduate student (primary) | "Get me the five papers I should read on X, and why." | Recommended picks with reasons, scannable results, clear provenance, one-click save |
| Undergraduate | "Explain this field to me without drowning me." | Plain-language summary first, then depth |
| Health or life-science reader | "What does the strongest evidence say?" | Evidence labels (meta-analysis, RCT) and impact signals at a glance |
| Engineer / practitioner | "Find the paper and the code or video that explains it." | Mixed media (papers and videos), open PDFs flagged |
| Researcher | "Track a topic and build a reading list." | Collections, notes, history, export |

## 2. Principles

1. **Answer first, sources always visible.** The summary sits beside the results, not in place of them. Each `[n]` in the summary links to a result card.
2. **Show progress honestly.** Sources report in one by one, results appear, then the summary types in. Never a fake spinner, never unlabelled demo data.
3. **Explain every ranking signal.** A recommended pick says why: impact band, evidence label and a one-line reason. No unexplained stars or scores.
4. **Limits are a feature, stated plainly.** A small "Demo · daily AI limit" badge is always visible. When a limit is hit, say which one, what still works, and when it resets.
5. **Calm density.** An academic tool. Prefer typographic hierarchy over gradients, glows and bouncing elements. Motion is functional and respects `prefers-reduced-motion`.
6. **Keyboard and touch are first-class.** No hover-only actions. Visible focus. ⌘K and `/` focus search.
7. **Truthful copy.** Describe only shipped features. No invented testimonials, logos or usage numbers.

## 3. Information architecture

```
(marketing)  /                       Landing: value prop, live search box, example prompts, how it works, sources, FAQ
             /privacy                Privacy and retention (Phase 2)
(app)        /search?q=&type=&sort=  Search and answer
             /library                Saved items and collections (today: /dashboard)
             /library/[id]           One collection
             /item/[id]              Reader: metadata, abstract, related work, PDF (Phase 3), notes, cite
             /history                Past searches, signed-in only (Phase 2)
             /account                Profile, sign-in methods, export, delete (Phase 2)
             /sign-in                Sign-in (Phase 2)
             /admin                  Owner-only: spend and quota dashboard (Phase 2, low priority)
```

Global: a slim top bar (logo, search, library, demo-limit badge, theme, account or "Sign in"), and an AI chat drawer docked right (bottom sheet on mobile).

## 4. Screens and required states

For each screen, design all of these states: **empty · loading · streaming · results · partial failure (some sources down) · error · over limit · mobile**.

### 4.1 Search and answer (`/search`): the core screen

- **Query bar:** sticky. It holds the current query, filter chips (Papers, Videos, Articles), sort (Relevance, Recent, Most cited, Quick reads) and a source status row: "OpenAlex ✓ 412 ms · arXiv ✓ · YouTube –". Each source shows pending, done, failed or skipped (no key).
- **Recommended sources** (new, see 4.2): a row of 5 picks above the regular results.
- **Answer panel:** a streaming summary with inline `[n]` citation chips, copy, collapse and "Ask a follow-up". Under it (Phase 1): 3–5 key findings, each with its `[n]`, and model-generated follow-up questions.
- **Result cards:**
  - Shown on every card: source badge, type, title, authors (truncate after 3, "+n"), venue · year · citations, a 2-line abstract with an expand control, and open-access PDF/DOI/PMID indicators.
  - Actions (always visible on touch, revealed on focus or hover on desktop): Save to collection, Cite, Open PDF, Open source.
  - Video variant: thumbnail with a duration badge and channel name.
- **Layout:** desktop is two columns (results 2/3, answer 1/3, sticky). Recommended spans the results column. Mobile order: answer (collapsed to 4 lines), recommended (horizontal scroll), results.
- **Empty (no query):** the 8 example prompts. They are pre-cached, so they answer instantly; say "Try one".

**Answer panel states:**

| State | What the user sees |
|---|---|
| Waiting for results | Panel skeleton labelled "Summary starts when results are in" |
| Streaming | Text types in; citation chips become live as they appear; `aria-live="polite"` |
| From cache | Renders at once; no special label needed |
| Over personal quota | "You've used today's 5 AI summaries. Results and recommendations still work. Resets in 6 h. Sign in for 20 a day." |
| App-wide daily cap reached | "The demo's AI allowance for today is used up. Resets at 00:00 UTC." |
| AI unavailable | "Summary unavailable right now. Results are unaffected." with a retry |
| Turnstile check | Invisible normally; if it falls back to an interactive challenge, show it inline in the panel, never as a page blocker |

### 4.2 Recommended sources (new, Phase 1)

Five picks: **3 landmarks** (all-time, highest field-normalized impact) and **2 recent** (last 3 years, by FWCI). Group them under two small labels, "Landmark" and "Recent".

**Recommended card** (more compact than a result card, same actions):

- Title, first author + "et al.", year, venue.
- **Impact band badge:** "Top 1% cited" or "Top 10% cited" for its field. Picks outside both bands show no badge.
- **Evidence label:** "Meta-analysis", "Systematic review", "RCT", or nothing. Must not read as a quality grade by colour alone; pair colour with text.
- **"Why recommended" line:** one sentence written by Claude, e.g. "Largest RCT on this question; cited by most later reviews." Mark it subtly as AI-written (a small sparkle icon with an accessible label).
- Citation count, open-access indicator, PMID link when present.
- A "How we rank" info popover explaining the rule in plain words: impact band first, then strength of evidence as a tie-breaker inside a band, retracted papers never shown.

**States:** loading (5 card skeletons) · picks without reasons yet (reason line shimmers, then fills in) · reasons unavailable (show the deterministic label instead, e.g. "Top 1% cited · Meta-analysis") · fewer than 5 qualify (show what there is, no filler) · none qualify (hide the row, no empty box) · mobile (horizontal scroll with snap).

### 4.3 Library (`/library`)

- Collections list and the saved items grid or list, with search inside the library, sort, bulk select and remove.
- Save flow: a popover to choose or create a collection (today it saves silently into the first collection, which is a gap to fix).
- Anonymous users: a quiet note "Saved on this device. Sign in to sync across devices."
- Empty state nudges the user to search.

### 4.4 Chat drawer

- Scoped to the current results or a collection. The scope chip is shown at the top.
- Messages render markdown: lists, tables, bold, code. Assistant messages cite `[n]`.
- Composer: auto-growing textarea, Enter to send and Shift+Enter for a newline, plus stop-generating and retry controls.
- Shows remaining AI answers for today near the composer; over-limit replaces the composer with the same message pattern as the answer panel.

### 4.5 Landing (`/`)

- Hero: a one-line promise and the real search box. The 8 example prompts run real, pre-cached searches.
- "How it works": search → recommended + summary → save.
- Sources actually searched: **OpenAlex** (including PubMed-indexed works), **arXiv**, **YouTube**. Do not mention Semantic Scholar or Crossref.
- An honest note that this is a free demo with a daily AI allowance.
- No pricing section. No testimonials, logos or usage numbers.

### 4.6 Sign-in and account (Phase 2)

- `/sign-in`: Google, GitHub, ORCID buttons, and "Email me a link". No passwords. Copy explains what signing in adds (sync, history, more AI answers); search and AI work without it.
- Magic-link sent and expired-link states.
- First sign-in with a local library: a one-time toast "Imported 14 saved items into your account."
- `/account`: connected sign-in methods, export (JSON, BibTeX), clear history, delete account (typed confirmation; explain it cannot be undone).
- `/history`: past searches, newest first, with re-run and clear; note the 90-day retention.

### 4.7 Admin (Phase 2, low priority)

One page: today's AI answers against the daily cap, credit remaining (manual entry), OpenAlex usage against its budget, cache hit rate, and a user lookup for quota overrides and bans. Utility styling is fine.

## 5. Design tokens (current baseline, open to change)

| Token | Light | Dark |
|---|---|---|
| `--primary` | `hsl(238 84% 67%)` indigo | same |
| `--background` | `hsl(0 0% 100%)` | `hsl(224 71% 4%)` |
| `--muted-foreground` | `hsl(220 9% 46%)` | `hsl(218 11% 65%)` |
| Radius | 0.75 rem | |
| Type | Geist Sans and Geist Mono | |
| Brand gradient | indigo `#6470f3` → violet `#8b5cf6` (use sparingly) | |

Needed, with contrast-checked pairs for both themes:

- Source-type colours: paper = blue, video = red, article = green.
- Evidence labels (meta-analysis / systematic review, RCT) and impact bands (top 1%, top 10%): a restrained, non-alarming scale. Text always carries the meaning.
- Status colours for source pending / done / failed / skipped, and for the limit messages (informational, not error red).

## 6. Accessibility and quality bar

- WCAG 2.2 AA: 4.5:1 for text, 3:1 for UI. Focus rings visible on every interactive element. Target size ≥ 24 px.
- Every icon-only button has an accessible name. Streaming regions use `aria-live="polite"`.
- Badges and labels never rely on colour alone.
- Reduced motion: no entrance animations, no infinite bounces, no shimmer (use a static placeholder).
- Breakpoints: 360, 768, 1024, 1280. The chat drawer becomes a full-height sheet below 768.

## 7. Data the UI must render (contract)

The search page consumes one NDJSON stream ([ADR-0003](../adr/0003-streamed-search-contract.md)):

```ts
type SearchEvent =
  | { type: "source:done"; source: "openalex" | "arxiv" | "youtube"; status: "ok" | "failed" | "skipped"; count: number; ms: number }
  | { type: "results"; results: Work[]; final: boolean }          // full snapshot; replaces the previous one
  | { type: "recommended"; picks: RecommendedWork[] }             // snapshot; sent again once reasons are ready
  | { type: "summary.delta"; text: string }
  | { type: "summary.unavailable"; reason: "user_quota" | "daily_cap" | "ai_down"; resetAt?: string }
  | { type: "findings"; items: { text: string; cites: number[] }[] }   // Phase 1
  | { type: "followups"; questions: string[] }                    // Phase 1
  | { type: "error"; message: string }
  | { type: "done"; cache: { search: boolean; summary: boolean } };

Work {
  id, openAlexId?, doi?, pmid?, arxivId?, title, authors[{name, affiliation?}], abstract?,
  url, source, sourceType: "paper" | "article" | "video" | "lecture",
  publishedDate?, venue?, citationCount?, isOpenAccess?, pdfUrl?,
  thumbnailUrl?, videoId?, channelName?, duration?, viewCount?
}
RecommendedWork extends Work {
  group: "landmark" | "recent",
  impactBand: "top1" | "top10" | null,
  evidence: "meta_analysis" | "systematic_review" | "rct" | null,
  reason?: string            // AI-written; absent until ready or if AI is unavailable
}
```

## 8. Deliverables requested

1. A token set (colour, type scale, spacing, radius, elevation, motion) for light and dark, including evidence, impact and status colours.
2. Components: query bar, filter chip, source status row, result card (paper and video), **recommended card and row**, **impact and evidence badges**, **"how we rank" popover**, answer panel with citation chips, key findings list, follow-up chips, **limit message and demo badge**, save popover, collection tile, chat drawer and message, empty, error and demo banners, top bar, sign-in buttons.
3. Page templates: `/` , `/search` (all states from 4.1 and 4.2), `/library`, `/library/[id]`, `/sign-in`, `/account`, `/history`, chat open on desktop and mobile.
4. Annotated interaction notes: streaming order (sources → results → recommended → summary → findings and follow-ups), keyboard map, and motion specs.
