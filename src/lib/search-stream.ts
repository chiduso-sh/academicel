import type { SearchEvent } from "@/types/search";
import { readNdjson } from "./ndjson";

/**
 * Client for `GET /api/search` (ADR-0003). Calls `onEvent` for each event as
 * it arrives and resolves when the stream ends. Abort `signal` to cancel: on a
 * new search or when the page unmounts.
 *
 * Client-safe. Events are trusted to match the contract (our own server; the
 * contract tests check it), but anything without a string `type` is dropped,
 * and the reducer ignores types it doesn't know, so newer servers stay compatible.
 */

export class SearchRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "SearchRequestError";
  }
}

const FALLBACK_MESSAGE = "Search failed. Please try again.";

function isEvent(value: unknown): value is SearchEvent {
  return typeof value === "object" && value !== null && typeof (value as { type?: unknown }).type === "string";
}

export async function streamSearch(
  query: string,
  opts: { signal: AbortSignal; onEvent: (event: SearchEvent) => void; fetch?: typeof fetch },
): Promise<void> {
  const fetchImpl = opts.fetch ?? fetch;
  const res = await fetchImpl(`/api/search?q=${encodeURIComponent(query)}`, {
    signal: opts.signal,
    headers: { Accept: "application/x-ndjson" },
  });

  if (!res.ok || !res.body) {
    // Validation errors come back as plain JSON with a user-safe message.
    const body = (await res.json().catch(() => null)) as { error?: unknown } | null;
    const message = typeof body?.error === "string" ? body.error : FALLBACK_MESSAGE;
    throw new SearchRequestError(message, res.status);
  }

  await readNdjson(res.body, (value) => {
    if (isEvent(value)) opts.onEvent(value);
  });
}
