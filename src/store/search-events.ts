import type { SearchResult } from "@/types";
import type { SearchEvent, SourceStatus } from "@/types/search";
import { toSearchResult } from "@/lib/work-view";

/**
 * The search page's state as a pure reducer over stream events, like React's
 * `useReducer`: (state, event) → next state. The store calls it; tests call
 * it directly.
 */

export interface SearchSlice {
  query: string;
  results: SearchResult[];
  totalCount: number;
  sources: SourceStatus[];
  /** True until the first results snapshot (or an error) arrives. */
  isLoading: boolean;
  /** True from the final results until the summary finishes or is unavailable. */
  isStreaming: boolean;
  aiSummary: string;
  summaryUnavailable: "user_quota" | "daily_cap" | "ai_down" | null;
  error: string | null;
}

export const emptySearch: SearchSlice = {
  query: "",
  results: [],
  totalCount: 0,
  sources: [],
  isLoading: false,
  isStreaming: false,
  aiSummary: "",
  summaryUnavailable: null,
  error: null,
};

export function startSearchState(query: string): SearchSlice {
  return { ...emptySearch, query, isLoading: true };
}

export function reduceSearchEvent(state: SearchSlice, event: SearchEvent): SearchSlice {
  switch (event.type) {
    case "source:done": {
      const status: SourceStatus = { source: event.source, status: event.status, count: event.count, ms: event.ms };
      return { ...state, sources: [...state.sources.filter((s) => s.source !== status.source), status] };
    }
    case "results": {
      // A snapshot replaces the list; it never appends (ADR-0003).
      const results = event.results.map(toSearchResult);
      return {
        ...state,
        results,
        totalCount: results.length,
        isLoading: false,
        // The summary follows the final snapshot when there is something to summarize.
        isStreaming: event.final ? results.length > 0 : state.isStreaming,
      };
    }
    case "summary.delta":
      return { ...state, aiSummary: state.aiSummary + event.text };
    case "summary.unavailable":
      return { ...state, isStreaming: false, summaryUnavailable: event.reason };
    case "error":
      return { ...state, isLoading: false, isStreaming: false, error: event.message };
    case "done":
      return { ...state, isLoading: false, isStreaming: false };
    default:
      // An event type from a newer server: ignore it.
      return state;
  }
}
