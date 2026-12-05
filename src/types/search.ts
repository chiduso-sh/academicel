import { z } from "zod";

/**
 * The search contract shared by server and client (ADR-0003, design brief §7).
 *
 * Client-safe: no `server-only`. Client code imports only the types, so Zod
 * stays out of the browser bundle; the server and the tests use the schemas.
 */

export const SOURCE_IDS = ["openalex", "arxiv", "youtube"] as const;
export const sourceIdSchema = z.enum(SOURCE_IDS);
export type SourceId = z.infer<typeof sourceIdSchema>;

export const workSchema = z.object({
  /** Stable across requests: `openalex:W123`, `arxiv:2401.01234`, `youtube:<videoId>`. */
  id: z.string().min(1),
  openAlexId: z.string().optional(),
  doi: z.string().optional(),
  pmid: z.string().optional(),
  arxivId: z.string().optional(),
  title: z.string().min(1),
  authors: z.array(z.object({ name: z.string(), affiliation: z.string().optional() })),
  abstract: z.string().optional(),
  url: z.string(),
  source: sourceIdSchema,
  sourceType: z.enum(["paper", "article", "video", "lecture"]),
  publishedDate: z.string().optional(),
  venue: z.string().optional(),
  citationCount: z.number().int().nonnegative().optional(),
  isOpenAccess: z.boolean().optional(),
  pdfUrl: z.string().optional(),
  thumbnailUrl: z.string().optional(),
  videoId: z.string().optional(),
  channelName: z.string().optional(),
  duration: z.string().optional(),
  viewCount: z.number().int().nonnegative().optional(),
});

export type Work = z.infer<typeof workSchema>;

export const sourceStatusSchema = z.object({
  source: sourceIdSchema,
  status: z.enum(["ok", "failed", "skipped"]),
  count: z.number().int().nonnegative(),
  ms: z.number().nonnegative(),
});

export type SourceStatus = z.infer<typeof sourceStatusSchema>;

/**
 * One line of the `GET /api/search` NDJSON stream.
 *
 * Contract rules (ADR-0003): new event types may be added, existing ones are
 * never changed, and clients ignore types they don't know. `recommended`,
 * `findings` and `followups` join in Phase 1.
 */
export const searchEventSchema = z.discriminatedUnion("type", [
  sourceStatusSchema.extend({ type: z.literal("source:done") }),
  z.object({
    type: z.literal("results"),
    results: z.array(workSchema),
    /** False for the early snapshot after the primary source; the client replaces, never appends. */
    final: z.boolean(),
  }),
  z.object({ type: z.literal("summary.delta"), text: z.string() }),
  z.object({
    type: z.literal("summary.unavailable"),
    reason: z.enum(["user_quota", "daily_cap", "ai_down"]),
    resetAt: z.string().optional(),
  }),
  z.object({ type: z.literal("error"), message: z.string() }),
  z.object({
    type: z.literal("done"),
    cache: z.object({ search: z.boolean(), summary: z.boolean() }),
  }),
]);

export type SearchEvent = z.infer<typeof searchEventSchema>;

export const NDJSON_CONTENT_TYPE = "application/x-ndjson";
