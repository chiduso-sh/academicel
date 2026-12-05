import "server-only";
import type { Logger } from "../../shared/logger";
import type { SourceId, Work } from "../work";

export type Fetch = typeof fetch;

export interface AdapterContext {
  /** Aborts when the per-source timeout fires or the client goes away. */
  signal: AbortSignal;
  /** Injected so tests replay recorded responses instead of calling the network. */
  fetch: Fetch;
  /** Request-scoped logger, for provider signals such as a low daily budget. */
  log: Logger;
}

/**
 * One provider (ADR-0001). An adapter queries its API, Zod-parses the reply,
 * and maps it to `Work`. It throws on a failed request; the orchestrator turns
 * that into a "failed" source status, never a failed search.
 *
 * Filters join this signature when they exist (Phase 1, shareable filters).
 */
export interface SourceAdapter {
  id: SourceId;
  /** False when the source needs config that isn't set, e.g. YouTube without a key. */
  enabled(): boolean;
  /** Upper bound for this source; the orchestrator aborts it after this long. */
  timeoutMs: number;
  search(query: string, ctx: AdapterContext): Promise<Work[]>;
}

export class SourceError extends Error {
  constructor(
    readonly source: SourceId,
    readonly status: number,
  ) {
    super(`${source} responded ${status}`);
    this.name = "SourceError";
  }
}

/** Identifies the app to providers; arXiv and OpenAlex both ask for a UA. Never includes user data. */
export const USER_AGENT = "Academicel/0.2 (academic search)";
