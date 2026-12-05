import "server-only";
import { z } from "zod";
import { safeUrl } from "@/lib/safe-url";
import type { Work } from "../work";
import { decodeXml } from "./decode";
import { SourceError, type SourceAdapter } from "./types";

/**
 * YouTube lectures and explainers (ADR-0001, D9). Only runs when
 * `YOUTUBE_API_KEY` is set; without it the source is "skipped", never faked
 * (audit M9).
 *
 * A search.list call costs 100 of the key's 10,000 free daily quota units, so
 * the 24 h search cache matters here most of all.
 */

const BASE_URL = "https://www.googleapis.com/youtube/v3/search";
export const YOUTUBE_MAX_RESULTS = 4;

const itemSchema = z.object({
  id: z.object({ videoId: z.string().regex(/^[\w-]{6,20}$/) }),
  snippet: z.object({
    title: z.string().min(1),
    description: z.string().nullish(),
    channelTitle: z.string().nullish(),
    publishedAt: z.string().nullish(),
    thumbnails: z.record(z.string(), z.object({ url: z.string().nullish() }).nullish()).nullish(),
  }),
});

const responseSchema = z.object({ items: z.array(z.unknown()).default([]) });

export function parseYouTubeResponse(body: unknown): Work[] {
  const parsed = responseSchema.safeParse(body);
  if (!parsed.success) throw new Error("youtube: unexpected response shape");
  return parsed.data.items.flatMap((raw): Work[] => {
    const item = itemSchema.safeParse(raw);
    if (!item.success) return [];
    const { id, snippet } = item.data;
    const thumbs = snippet.thumbnails ?? {};
    // The Data API HTML-escapes titles and descriptions ("Q&amp;A").
    const channel = snippet.channelTitle ? decodeXml(snippet.channelTitle) : undefined;
    const description = snippet.description ? decodeXml(snippet.description).trim() : undefined;
    return [
      {
        id: `youtube:${id.videoId}`,
        videoId: id.videoId,
        title: decodeXml(snippet.title),
        authors: channel ? [{ name: channel }] : [],
        channelName: channel,
        abstract: description || undefined,
        url: `https://www.youtube.com/watch?v=${id.videoId}`,
        source: "youtube",
        sourceType: "video",
        publishedDate: snippet.publishedAt?.slice(0, 10),
        thumbnailUrl: safeUrl(thumbs.high?.url) ?? safeUrl(thumbs.medium?.url) ?? safeUrl(thumbs.default?.url),
      },
    ];
  });
}

export function youTubeUrl(query: string, apiKey: string): string {
  const params = new URLSearchParams({
    part: "snippet",
    type: "video",
    maxResults: String(YOUTUBE_MAX_RESULTS),
    q: `${query} lecture`,
    relevanceLanguage: "en",
    safeSearch: "strict",
    key: apiKey,
  });
  return `${BASE_URL}?${params}`;
}

export function createYouTubeAdapter(config: { apiKey?: string }): SourceAdapter {
  return {
    id: "youtube",
    enabled: () => Boolean(config.apiKey),
    timeoutMs: 4_000,
    async search(query, ctx) {
      if (!config.apiKey) return [];
      const res = await ctx.fetch(youTubeUrl(query, config.apiKey), {
        headers: { Accept: "application/json" },
        signal: ctx.signal,
        cache: "no-store",
      });
      if (!res.ok) throw new SourceError("youtube", res.status);
      return parseYouTubeResponse(await res.json());
    },
  };
}
