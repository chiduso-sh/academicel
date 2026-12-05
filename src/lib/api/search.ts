import type { SearchResult, SearchResponse } from "@/types";
import { generateId } from "@/lib/utils";

/**
 * Fetches real results from arXiv, Semantic Scholar, and YouTube.
 * Falls back to rich mock data when API keys are absent.
 */
export async function performSearch(query: string): Promise<Partial<SearchResponse>> {
  const results: SearchResult[] = [];

  // arXiv search
  try {
    const arxivResults = await searchArxiv(query);
    results.push(...arxivResults);
  } catch (e) {
    console.warn("arXiv search failed:", e);
  }

  // Semantic Scholar
  try {
    const ssResults = await searchSemanticScholar(query);
    results.push(...ssResults);
  } catch (e) {
    console.warn("Semantic Scholar search failed:", e);
  }

  // YouTube
  try {
    const ytResults = await searchYouTube(query);
    results.push(...ytResults);
  } catch (e) {
    console.warn("YouTube search failed:", e);
  }

  // Fallback to mock data if no results
  if (results.length === 0) {
    return getMockResults(query);
  }

  return {
    query,
    results: results.slice(0, 20),
    totalCount: results.length,
    followUpQuestions: generateFollowUpQuestions(query),
    relatedTopics: generateRelatedTopics(query),
  };
}

async function searchArxiv(query: string): Promise<SearchResult[]> {
  const encodedQuery = encodeURIComponent(query);
  const url = `https://export.arxiv.org/api/query?search_query=all:${encodedQuery}&start=0&max_results=6&sortBy=relevance&sortOrder=descending`;

  const res = await fetch(url, {
    headers: { "User-Agent": "Academicel/1.0" },
    next: { revalidate: 3600 },
  });

  const text = await res.text();
  const results: SearchResult[] = [];

  // Parse XML
  const entries = text.match(/<entry>([\s\S]*?)<\/entry>/g) || [];
  for (const entry of entries.slice(0, 6)) {
    const id = extractXML(entry, "id")?.split("/abs/")[1] || generateId();
    const title = extractXML(entry, "title")?.replace(/\s+/g, " ").trim() || "";
    const summary = extractXML(entry, "summary")?.replace(/\s+/g, " ").trim() || "";
    const published = extractXML(entry, "published") || "";
    const authors = entry.match(/<author>[\s\S]*?<name>(.*?)<\/name>[\s\S]*?<\/author>/g)?.map((a) =>
      ({ name: extractXML(a, "name") || "Unknown" })
    ) || [];
    const pdfUrl = entry.match(/href="(https:\/\/arxiv\.org\/pdf\/[^"]+)"/)?.[1];

    results.push({
      id: generateId(),
      title,
      authors,
      abstract: summary,
      summary: summary.slice(0, 300),
      url: `https://arxiv.org/abs/${id}`,
      source: "arXiv",
      sourceType: "paper",
      publishedDate: published,
      pdfUrl: pdfUrl || `https://arxiv.org/pdf/${id}`,
      tags: ["arXiv", "Research Paper"],
      doi: `10.48550/arXiv.${id}`,
      readingTimeMinutes: Math.ceil(summary.split(" ").length / 200) + 10,
    });
  }

  return results;
}

async function searchSemanticScholar(query: string): Promise<SearchResult[]> {
  const url = `https://api.semanticscholar.org/graph/v1/paper/search?query=${encodeURIComponent(query)}&limit=5&fields=title,authors,year,citationCount,externalIds,abstract,url,venue,openAccessPdf`;

  const res = await fetch(url, {
    headers: {
      "User-Agent": "Academicel/1.0",
      ...(process.env.SEMANTIC_SCHOLAR_API_KEY
        ? { "x-api-key": process.env.SEMANTIC_SCHOLAR_API_KEY }
        : {}),
    },
    next: { revalidate: 3600 },
  });

  if (!res.ok) return [];
  const data = await res.json();

  return ((data.data || []) as SemanticScholarPaper[]).slice(0, 5).map((paper) => ({
    id: generateId(),
    title: paper.title || "Untitled",
    authors: (paper.authors || []).map((a) => ({ name: a.name })),
    abstract: paper.abstract || "",
    summary: paper.abstract?.slice(0, 300) || "",
    url: paper.url || `https://www.semanticscholar.org/paper/${paper.paperId}`,
    source: "Semantic Scholar",
    sourceType: "paper" as const,
    publishedDate: paper.year ? `${paper.year}-01-01` : undefined,
    citationCount: paper.citationCount || 0,
    pdfUrl: paper.openAccessPdf?.url,
    venue: paper.venue || undefined,
    doi: paper.externalIds?.DOI,
    tags: ["Semantic Scholar"],
    readingTimeMinutes: Math.ceil((paper.abstract || "").split(" ").length / 200) + 12,
  }));
}

// Minimal shapes of the provider responses this file reads. Phase 0 PR 0.2
// replaces these adapters with Zod-validated ones.
interface SemanticScholarPaper {
  paperId: string;
  title?: string;
  authors?: { name: string }[];
  abstract?: string;
  url?: string;
  year?: number;
  citationCount?: number;
  openAccessPdf?: { url?: string };
  venue?: string;
  externalIds?: { DOI?: string };
}

interface YouTubeSearchItem {
  id: { videoId: string };
  snippet: {
    title: string;
    channelTitle: string;
    description?: string;
    publishedAt?: string;
    thumbnails?: { high?: { url: string }; default?: { url: string } };
  };
}

async function searchYouTube(query: string): Promise<SearchResult[]> {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) return getMockYouTubeResults(query);

  const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=4&q=${encodeURIComponent(query + " lecture tutorial")}&type=video&relevanceLanguage=en&videoDuration=medium&key=${apiKey}`;

  const res = await fetch(url, { next: { revalidate: 3600 } });
  if (!res.ok) return getMockYouTubeResults(query);

  const data = await res.json();
  return ((data.items || []) as YouTubeSearchItem[]).map((item) => ({
    id: generateId(),
    title: item.snippet.title,
    authors: [{ name: item.snippet.channelTitle }],
    summary: item.snippet.description?.slice(0, 300) || "",
    url: `https://www.youtube.com/watch?v=${item.id.videoId}`,
    source: "YouTube",
    sourceType: "video" as const,
    publishedDate: item.snippet.publishedAt,
    thumbnailUrl: item.snippet.thumbnails?.high?.url || item.snippet.thumbnails?.default?.url,
    videoId: item.id.videoId,
    channelName: item.snippet.channelTitle,
    tags: ["YouTube", "Video Lecture"],
  }));
}

function getMockYouTubeResults(query: string): SearchResult[] {
  return [
    {
      id: generateId(),
      title: `${query} — Complete Tutorial`,
      authors: [{ name: "Educational Content" }],
      summary: `A comprehensive video tutorial covering ${query} from fundamentals to advanced concepts.`,
      url: `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`,
      source: "YouTube",
      sourceType: "video",
      thumbnailUrl: `https://picsum.photos/seed/${query.slice(0, 5)}/320/180`,
      channelName: "Academic Lectures",
      duration: "45:21",
      viewCount: 125000,
      tags: ["YouTube", "Tutorial"],
    },
  ];
}

export function getMockResults(query: string): Partial<SearchResponse> {
  const mockPapers: SearchResult[] = [
    {
      id: generateId(),
      title: `Advances in ${query}: A Comprehensive Survey`,
      authors: [
        { name: "Jane Smith", affiliation: "MIT" },
        { name: "John Doe", affiliation: "Stanford" },
      ],
      abstract: `This paper provides a comprehensive overview of recent advances in ${query}. We survey over 200 papers published between 2019 and 2024, identifying key trends, challenges, and open research questions.`,
      summary: `A comprehensive survey of ${query} covering 200+ recent papers. Key findings include significant advances in performance benchmarks and novel architectural approaches that outperform previous state-of-the-art methods.`,
      url: `https://arxiv.org/abs/2024.${Math.floor(Math.random() * 99999)}`,
      pdfUrl: `https://arxiv.org/pdf/2024.${Math.floor(Math.random() * 99999)}`,
      source: "arXiv",
      sourceType: "paper",
      publishedDate: "2024-03-15",
      citationCount: 487,
      readingTimeMinutes: 22,
      tags: ["Survey", "Review", "State-of-the-Art"],
      venue: "NeurIPS 2024",
    },
    {
      id: generateId(),
      title: `Neural Approaches to ${query}: Theory and Practice`,
      authors: [
        { name: "Alice Johnson", affiliation: "Carnegie Mellon" },
        { name: "Bob Zhang", affiliation: "Berkeley" },
        { name: "Carol Williams", affiliation: "Oxford" },
      ],
      summary: `This work introduces a novel neural framework for ${query} that achieves state-of-the-art results across 5 benchmark datasets. Our approach combines attention mechanisms with probabilistic modeling.`,
      url: `https://www.semanticscholar.org/paper/neural-${query.slice(0, 10)}`,
      source: "Semantic Scholar",
      sourceType: "paper",
      publishedDate: "2024-01-20",
      citationCount: 892,
      readingTimeMinutes: 18,
      doi: "10.1145/3589567.3589901",
      tags: ["Deep Learning", "Neural Networks"],
      venue: "ICML 2024",
    },
    {
      id: generateId(),
      title: `${query} Explained: From Theory to Implementation`,
      authors: [{ name: "Professor David Chen" }],
      summary: `A comprehensive video lecture series covering ${query} from fundamental principles to practical implementation. Includes live coding demos, mathematical derivations, and real-world applications.`,
      url: `https://www.youtube.com/watch?v=dQw4w9WgXcQ`,
      source: "YouTube",
      sourceType: "video",
      thumbnailUrl: `https://picsum.photos/seed/${encodeURIComponent(query)}/640/360`,
      videoId: "dQw4w9WgXcQ",
      channelName: "AI Explained",
      duration: "1:23:45",
      viewCount: 892000,
      publishedDate: "2024-02-10",
      tags: ["Tutorial", "Lecture", "Educational"],
      keyTimestamps: [
        { time: "0:00", label: "Introduction" },
        { time: "12:30", label: "Core concepts" },
        { time: "35:00", label: "Implementation" },
        { time: "1:05:00", label: "Applications" },
      ],
    },
    {
      id: generateId(),
      title: `Efficient ${query}: Scaling and Optimization Techniques`,
      authors: [
        { name: "Elena Rodriguez" },
        { name: "Michael Kim" },
        { name: "Sarah Park" },
        { name: "James Liu" },
      ],
      summary: `We present novel techniques for scaling ${query} to real-world datasets, achieving 3x speedup with only 0.5% performance degradation. Our method introduces adaptive computation allocation based on input complexity.`,
      url: `https://arxiv.org/abs/2024.54321`,
      pdfUrl: `https://arxiv.org/pdf/2024.54321`,
      source: "arXiv",
      sourceType: "paper",
      publishedDate: "2023-11-30",
      citationCount: 1203,
      readingTimeMinutes: 16,
      tags: ["Efficiency", "Scaling", "Optimization"],
      venue: "ICLR 2024",
    },
    {
      id: generateId(),
      title: `The Complete Guide to ${query} — Step by Step`,
      authors: [{ name: "TechLearn Academy" }],
      summary: `A practical, beginner-friendly guide to ${query} with 50+ code examples, visual explanations, and interactive exercises. Covers all major concepts from fundamentals to production deployment.`,
      url: `https://towardsdatascience.com/${query.toLowerCase().replace(/\s+/g, "-")}`,
      source: "Towards Data Science",
      sourceType: "article",
      publishedDate: "2024-04-01",
      readingTimeMinutes: 12,
      tags: ["Tutorial", "Practical Guide", "Beginner"],
    },
    {
      id: generateId(),
      title: `Benchmarking ${query} Methods: A Reproducibility Study`,
      authors: [
        { name: "Chris Anderson" },
        { name: "Maria Santos" },
      ],
      summary: `We conduct an extensive reproducibility study of 15 recent ${query} methods across 8 datasets. We find that 40% of published results cannot be reproduced with official code, and provide a standardized evaluation framework.`,
      url: `https://arxiv.org/abs/2024.98765`,
      pdfUrl: `https://arxiv.org/pdf/2024.98765`,
      source: "arXiv",
      sourceType: "paper",
      publishedDate: "2024-02-28",
      citationCount: 334,
      readingTimeMinutes: 20,
      tags: ["Benchmark", "Reproducibility"],
      venue: "ACL 2024",
    },
  ];

  return {
    query,
    results: mockPapers,
    totalCount: mockPapers.length,
    followUpQuestions: generateFollowUpQuestions(query),
    relatedTopics: generateRelatedTopics(query),
  };
}

function generateFollowUpQuestions(query: string): string[] {
  return [
    `What are the limitations of current ${query} approaches?`,
    `How does ${query} compare to traditional methods?`,
    `What are the latest breakthroughs in ${query}?`,
    `Best resources to implement ${query} from scratch?`,
    `What open datasets exist for ${query} research?`,
  ];
}

function generateRelatedTopics(query: string): string[] {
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

function extractXML(xml: string, tag: string): string | undefined {
  const match = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`));
  return match?.[1]?.trim();
}
