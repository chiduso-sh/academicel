import "server-only";
import { z } from "zod";

/**
 * The one shape every source maps to (design brief §7, ADR-0001).
 *
 * It is a Zod schema, not just a type, because works also come back from the
 * Redis cache, which counts as outside input (D25): a cached entry written by
 * an older deploy must be re-checked before use.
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

/** Abstracts are capped so one long record can't bloat the cache or a prompt. */
export const ABSTRACT_MAX_CHARS = 4000;

export function clampAbstract(text: string | undefined): string | undefined {
  const clean = text?.replace(/\s+/g, " ").trim();
  if (!clean) return undefined;
  return clean.length > ABSTRACT_MAX_CHARS ? `${clean.slice(0, ABSTRACT_MAX_CHARS - 1)}…` : clean;
}

/** `https://doi.org/10.1000/ABC` or `doi:10.1000/abc` → `10.1000/abc` (DOIs are case-insensitive). */
export function normalizeDoi(raw: string | null | undefined): string | undefined {
  if (!raw) return undefined;
  const doi = raw
    .trim()
    .replace(/^https?:\/\/(dx\.)?doi\.org\//i, "")
    .replace(/^doi:/i, "")
    .toLowerCase();
  return /^10\.\d{4,9}\/\S+$/.test(doi) ? doi : undefined;
}

/** The arXiv id inside an arXiv DOI (`10.48550/arxiv.2401.01234` → `2401.01234`). */
export function arxivIdFromDoi(doi: string | undefined): string | undefined {
  return doi?.match(/^10\.48550\/arxiv\.(.+)$/i)?.[1];
}
