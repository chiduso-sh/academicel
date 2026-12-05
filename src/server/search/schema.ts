import "server-only";
import { z } from "zod";
import { parseWith, type Parsed } from "../shared/validation";

export const QUERY_MAX_CHARS = 300;

/** Unicode-normalize, trim and collapse whitespace; the result is also the cache-key form (Phase 0.2). */
export function normalizeQuery(raw: string): string {
  return raw.normalize("NFKC").trim().replace(/\s+/g, " ");
}

export const searchQuerySchema = z
  .string({ error: "Query parameter is required" })
  .transform(normalizeQuery)
  .pipe(
    z
      .string()
      .min(1, "Query parameter is required")
      .max(QUERY_MAX_CHARS, `Query must be at most ${QUERY_MAX_CHARS} characters`),
  );

export const searchParamsSchema = z.object({ q: searchQuerySchema });

export type SearchParams = z.output<typeof searchParamsSchema>;

export function parseSearchParams(params: URLSearchParams): Parsed<SearchParams> {
  return parseWith(searchParamsSchema, { q: params.get("q") ?? "" });
}
