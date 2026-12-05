import type { SearchResult } from "@/types";
import type { SourceId, Work } from "@/types/search";

/**
 * Map a streamed `Work` to the `SearchResult` shape today's components read.
 * Temporary: the 2b search redesign renders `Work` directly and deletes this.
 */

export const SOURCE_LABEL: Record<SourceId, string> = {
  openalex: "OpenAlex",
  arxiv: "arXiv",
  youtube: "YouTube",
};

export function toSearchResult(work: Work): SearchResult {
  return {
    id: work.id,
    title: work.title,
    authors: work.authors,
    abstract: work.abstract,
    summary: work.abstract?.slice(0, 300),
    url: work.url,
    source: SOURCE_LABEL[work.source],
    sourceType: work.sourceType,
    publishedDate: work.publishedDate,
    citationCount: work.citationCount,
    pdfUrl: work.pdfUrl,
    doi: work.doi,
    venue: work.venue,
    thumbnailUrl: work.thumbnailUrl,
    videoId: work.videoId,
    channelName: work.channelName,
    tags: [SOURCE_LABEL[work.source]],
  };
}
