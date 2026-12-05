# 0004 · Data model: canonical works, Drizzle on Neon, no pgvector

**Status:** Accepted · **Date:** 2026-12-05 · **Decisions:** D16, D17, D18, D24

## Context

From Phase 2, signed-in users keep their library, notes and search history in Postgres. The same paper can arrive from different sources and different searches, so saved items need a stable identity. Neon is the free Postgres host (D2), and functions are serverless, so connections must suit short-lived invocations.

## Decision

1. **Drizzle ORM and Drizzle Kit migrations**, on Neon's serverless driver. Migrations run in CI against the preview's Neon branch before deploy.
2. **A canonical `works` table**, keyed by our own id with unique OpenAlex id and DOI. Saved items and notes reference a work, never a copied blob.
3. **Search history** only for signed-in users, kept 90 days, deleted by a daily Cron job. Anonymous queries exist only as aggregate counts; query text never goes to logs or analytics.
4. **No pgvector in v1.** "Related work" uses OpenAlex `related_works`. Embeddings arrive only with semantic library search.

```mermaid
erDiagram
  user ||--o{ session : has
  user ||--o{ account : "signs in with"
  user ||--o{ collection : owns
  user ||--o{ saved_item : owns
  user ||--o{ note : writes
  user ||--o{ search_history : "has (90 days)"
  collection ||--o{ saved_item : contains
  work ||--o{ saved_item : "is saved as"
  work ||--o{ note : "is annotated by"
```

| Table | Key columns | Notes |
|---|---|---|
| `user`, `session`, `account`, `verification` | Better Auth schema | Plus `role`, `banned`, `localImportDoneAt` |
| `works` | `id` (uuid), `openalex_id` unique null, `doi` unique null, `arxiv_id`, `pmid`, `title`, `authors` jsonb, `year`, `venue`, `abstract`, `url`, `pdf_url`, `source_type`, `metadata` jsonb, `updated_at` | Upserted on save; looked up by OpenAlex id, then DOI, then arXiv id |
| `collections` | `id`, `user_id`, `name`, `created_at` | Unique `(user_id, lower(name))` so the merge can match by name |
| `saved_items` | `id`, `user_id`, `work_id`, `collection_id` null, `created_at` | Unique `(user_id, work_id, collection_id)` |
| `notes` | `id`, `user_id`, `work_id`, `body`, `updated_at` | Body is untrusted text when used in prompts |
| `search_history` | `id`, `user_id`, `query`, `filters` jsonb, `created_at` | Index on `(user_id, created_at)`; retention job deletes rows older than 90 days |

Every user-owned table cascades on user delete, so account deletion (D37) is one statement inside a transaction.

## Alternatives considered

| Option | Why not |
|---|---|
| Prisma | Heavier client and engine on serverless; Drizzle is SQL-first, light, and works with Neon's HTTP driver |
| Copy full work JSON into each saved item | Duplicates data, no single place to refresh metadata, no cross-user dedupe |
| History for anonymous users | Privacy cost with little value; they can keep the URL |
| pgvector now | No feature needs it yet; it adds an embeddings vendor and cost |

## Consequences

- Saving a paper is an upsert into `works` plus an insert into `saved_items`; it must be idempotent so double clicks and the first-sign-in merge are safe.
- Works without an OpenAlex id or DOI (some YouTube videos, some arXiv items) are matched by arXiv id or normalized URL; rare duplicates are acceptable.
- Every preview deploy gets a Neon branch, which depends on Neon's free branch limit (confirm at setup).
- Adding semantic search later means a new `work_embeddings` table and an ADR, without changing existing tables.
