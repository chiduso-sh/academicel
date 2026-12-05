import "server-only";
import type { Env } from "../../shared/env";
import { createArxivAdapter } from "./arxiv";
import { createOpenAlexAdapter } from "./openalex";
import type { SourceAdapter } from "./types";
import { createYouTubeAdapter } from "./youtube";

/** The v1 sources, in merge order: OpenAlex first as the primary (ADR-0001). */
export function createAdapters(env: Pick<Env, "OPENALEX_API_KEY" | "YOUTUBE_API_KEY">): SourceAdapter[] {
  return [
    createOpenAlexAdapter({ apiKey: env.OPENALEX_API_KEY }),
    createArxivAdapter(),
    createYouTubeAdapter({ apiKey: env.YOUTUBE_API_KEY }),
  ];
}
