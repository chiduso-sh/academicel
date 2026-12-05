import "server-only";
import type { SearchEvent, SourceStatus, Work } from "@/types/search";
import type { Logger } from "../shared/logger";
import { allSourcesFailed, type SearchOutcome } from "./search";

/**
 * Turns one search into the NDJSON event stream of ADR-0003:
 *
 *   source:done × n → results (early, optional) → results (final)
 *   → summary.delta × n | summary.unavailable → done
 *
 * Rules it enforces:
 * - `done` is always the last line, even after an `error`.
 * - The summary starts only after the final results, so its sources are stable.
 * - A summary failure never becomes `error`: results stay, and the summary slot
 *   gets `summary.unavailable` (D30).
 * - When the client disconnects, upstream work is aborted and nothing more is written.
 */

export interface SearchHooks {
  signal: AbortSignal;
  onSource: (status: SourceStatus) => void;
  onPartial: (works: Work[]) => void;
}

export interface StreamDeps {
  search: (query: string, hooks: SearchHooks) => Promise<SearchOutcome>;
  /** Yields summary text chunks for the top results. Throwing means "AI unavailable". */
  summarize: (query: string, works: Work[], signal: AbortSignal) => AsyncIterable<string>;
  log: Logger;
  /** The request's signal; aborts when the client goes away. */
  signal?: AbortSignal;
}

/** One event per line; JSON.stringify escapes newlines inside strings, so lines never split. */
export function encodeEvent(event: SearchEvent): string {
  return `${JSON.stringify(event)}\n`;
}

export const SEARCH_FAILED_MESSAGE = "Search failed. Please try again.";
export const SOURCES_DOWN_MESSAGE = "Search sources are unavailable right now. Please try again shortly.";

export function searchEventStream(query: string, deps: StreamDeps): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  const controller = new AbortController();
  const signal = deps.signal ? AbortSignal.any([deps.signal, controller.signal]) : controller.signal;
  const started = performance.now();

  return new ReadableStream<Uint8Array>({
    async start(stream) {
      let open = true;
      const send = (event: SearchEvent) => {
        if (!open || signal.aborted) return;
        stream.enqueue(encoder.encode(encodeEvent(event)));
      };

      let outcome: SearchOutcome | undefined;
      let summary: "streamed" | "unavailable" | "none" = "none";

      try {
        outcome = await deps.search(query, {
          signal,
          onSource: (status) => send({ type: "source:done", ...status }),
          onPartial: (works) => send({ type: "results", results: works, final: false }),
        });

        if (allSourcesFailed(outcome.sources)) {
          send({ type: "error", message: SOURCES_DOWN_MESSAGE });
        } else {
          send({ type: "results", results: outcome.works, final: true });

          if (outcome.works.length > 0 && !signal.aborted) {
            try {
              for await (const text of deps.summarize(query, outcome.works, signal)) {
                if (signal.aborted) break;
                if (text) send({ type: "summary.delta", text });
              }
              summary = "streamed";
            } catch (error) {
              if (!signal.aborted) {
                deps.log.warn("summary_failed", { error: error instanceof Error ? error : String(error) });
                send({ type: "summary.unavailable", reason: "ai_down" });
                summary = "unavailable";
              }
            }
          }
        }
      } catch (error) {
        deps.log.error("search_stream_failed", { error: error instanceof Error ? error : String(error) });
        send({ type: "error", message: SEARCH_FAILED_MESSAGE });
      }

      send({ type: "done", cache: { search: outcome?.cache === "hit", summary: false } });

      // The request summary line is written at the first byte, so the outcome gets its own line.
      deps.log.info("search_stream_done", {
        ms: Math.round(performance.now() - started),
        aborted: signal.aborted,
        cache: outcome?.cache,
        results: outcome?.works.length,
        sources: outcome?.sources,
        summary,
      });

      open = false;
      try {
        stream.close();
      } catch {
        // Already cancelled by the client.
      }
    },
    cancel() {
      controller.abort();
    },
  });
}
