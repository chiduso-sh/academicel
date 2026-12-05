import "server-only";

/**
 * Helpers for building `Work` records. The schema itself lives in
 * `src/types/search.ts`, shared with the client (ADR-0003).
 */

export { SOURCE_IDS, sourceIdSchema, workSchema, type SourceId, type Work } from "@/types/search";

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
