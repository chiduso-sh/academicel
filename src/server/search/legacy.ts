import "server-only";
import type { SearchResult } from "@/types";
import type { SourceId, Work } from "./work";

/**
 * Bridge from `Work` to the `SearchResult` shape today's client and AI code
 * read. It keeps the UI working while retrieval changes underneath.
 *
 * Temporary: Phase 0.3 streams `Work` directly and the client store migrates,
 * at which point this file is deleted.
 */

const SOURCE_LABEL: Record<SourceId, string> = {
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

// Templated suggestions, carried over unchanged so the answer panel keeps its
// chips. Phase 1 replaces them with model-generated follow-ups (structured output).

export function legacyFollowUpQuestions(query: string): string[] {
  return [
    `What are the limitations of current ${query} approaches?`,
    `How does ${query} compare to traditional methods?`,
    `What are the latest breakthroughs in ${query}?`,
    `Best resources to implement ${query} from scratch?`,
    `What open datasets exist for ${query} research?`,
  ];
}

export function legacyRelatedTopics(query: string): string[] {
  const words = query.toLowerCase().split(" ");
  const topics: string[] = [];
  if (words.some((w) => ["ai", "ml", "learning", "neural", "deep"].includes(w))) {
    topics.push("Transformers", "Large Language Models", "Computer Vision", "Reinforcement Learning");
  }
  if (words.some((w) => ["climate", "environment", "carbon"].includes(w))) {
    topics.push("Climate Modeling", "Carbon Capture", "Renewable Energy", "Ocean Acidification");
  }
  if (words.some((w) => ["quantum", "computing", "computer"].includes(w))) {
    topics.push("Quantum Algorithms", "Error Correction", "Qubits", "Quantum Supremacy");
  }
  return topics.length > 0
    ? topics
    : [`${query} applications`, `${query} history`, `${query} future trends`, "Related research"];
}
