import "server-only";
import type { Work } from "./work";

/**
 * Combine per-source lists into one list (03-architecture, "Information
 * retrieval" steps 3–4).
 *
 * Ranking is a plain round-robin for now, so each source's best hits sit near
 * the top. Reciprocal-rank fusion with `RANKING_VERSION` replaces it in
 * Phase 1.
 */

/** Round-robin merge: 1st of each list, then 2nd of each, and so on. */
export function interleave<T>(lists: readonly (readonly T[])[]): T[] {
  const out: T[] = [];
  const longest = Math.max(0, ...lists.map((l) => l.length));
  for (let i = 0; i < longest; i++) {
    for (const list of lists) if (i < list.length) out.push(list[i]);
  }
  return out;
}

// Shorter titles ("Introduction", "Editorial") collide across unrelated works.
const MIN_TITLE_KEY_CHARS = 16;

/**
 * Lowercase, strip accents, and keep only letters and digits in any script,
 * so "Attention Is All You Need." and "attention is all you need" match while
 * non-Latin titles keep a meaningful key.
 */
export function titleKey(title: string): string | undefined {
  const key = title
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "");
  return key.length >= MIN_TITLE_KEY_CHARS ? key : undefined;
}

/** Identity keys, strongest first: DOI, OpenAlex id, arXiv id, then title (papers only). */
export function identityKeys(work: Work): string[] {
  const keys: string[] = [];
  if (work.doi) keys.push(`doi:${work.doi.toLowerCase()}`);
  if (work.openAlexId) keys.push(`openalex:${work.openAlexId}`);
  if (work.arxivId) keys.push(`arxiv:${work.arxivId.toLowerCase()}`);
  if (work.videoId) keys.push(`youtube:${work.videoId}`);
  if (work.sourceType !== "video") {
    const t = titleKey(work.title);
    if (t) keys.push(`title:${t}`);
  }
  return keys;
}

/**
 * Fill the gaps in `kept` from `dup`. The kept record keeps its id, position
 * and title; the duplicate contributes identifiers, an open PDF, a citation
 * count, an abstract and a real venue when the kept one lacks them.
 */
function mergeInto(kept: Work, dup: Work): void {
  kept.doi ??= dup.doi;
  kept.openAlexId ??= dup.openAlexId;
  kept.arxivId ??= dup.arxivId;
  kept.pmid ??= dup.pmid;
  kept.pdfUrl ??= dup.pdfUrl;
  kept.citationCount ??= dup.citationCount;
  kept.abstract ??= dup.abstract;
  kept.publishedDate ??= dup.publishedDate;
  if (dup.isOpenAccess) kept.isOpenAccess = true;
  // A journal name beats the generic "arXiv" placeholder.
  if (!kept.venue || (kept.venue === "arXiv" && dup.venue && dup.venue !== "arXiv")) kept.venue = dup.venue;
  if (kept.authors.length === 0) kept.authors = dup.authors;
}

/**
 * Drop works that refer to the same item, keeping the first occurrence (the
 * higher-ranked one) and merging the duplicates' fields into it. Inputs are
 * not mutated.
 */
export function dedupe(works: readonly Work[]): Work[] {
  const byKey = new Map<string, Work>();
  const out: Work[] = [];

  for (const work of works) {
    const keys = identityKeys(work);
    const existing = keys.map((k) => byKey.get(k)).find((w): w is Work => w !== undefined);
    if (existing) {
      mergeInto(existing, work);
      // Register the duplicate's keys (and any the merge added) so a third copy matches too.
      for (const k of [...keys, ...identityKeys(existing)]) byKey.set(k, existing);
      continue;
    }
    const copy: Work = { ...work, authors: [...work.authors] };
    for (const k of keys) byKey.set(k, copy);
    out.push(copy);
  }
  return out;
}

/** The result list cap after merging; the summary only reads the top 5. */
export const MAX_RESULTS = 25;

export function mergeSourceResults(lists: readonly (readonly Work[])[]): Work[] {
  return dedupe(interleave(lists)).slice(0, MAX_RESULTS);
}
