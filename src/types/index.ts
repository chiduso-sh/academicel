export type SourceType = "paper" | "article" | "video" | "blog" | "docs" | "lecture";

export interface Author {
  name: string;
  affiliation?: string;
  url?: string;
}

export interface SearchResult {
  id: string;
  title: string;
  authors: Author[];
  abstract?: string;
  summary?: string;
  url: string;
  source: string;
  sourceType: SourceType;
  publishedDate?: string;
  citationCount?: number;
  readingTimeMinutes?: number;
  tags?: string[];
  thumbnailUrl?: string;
  pdfUrl?: string;
  doi?: string;
  venue?: string;
  score?: number;
  // YouTube specific
  videoId?: string;
  channelName?: string;
  duration?: string;
  viewCount?: number;
  keyTimestamps?: { time: string; label: string }[];
}

export interface SearchQuery {
  query: string;
  filters?: SearchFilters;
  page?: number;
  limit?: number;
}

export interface SearchFilters {
  sourceTypes?: SourceType[];
  dateRange?: { from?: string; to?: string };
  minCitations?: number;
  tags?: string[];
  sortBy?: "relevance" | "date" | "citations" | "readTime";
}

export interface SearchResponse {
  query: string;
  results: SearchResult[];
  totalCount: number;
  aiSummary?: string;
  followUpQuestions?: string[];
  relatedTopics?: string[];
  sources?: string[];
  processingTimeMs?: number;
}

export interface AIMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  citations?: Citation[];
  timestamp: Date;
  isStreaming?: boolean;
}

export interface Citation {
  id: string;
  title: string;
  url: string;
  source: string;
  snippet?: string;
}

export interface Collection {
  id: string;
  name: string;
  description?: string;
  items: SavedResource[];
  createdAt: Date;
  updatedAt: Date;
  color?: string;
  icon?: string;
}

export interface SavedResource {
  id: string;
  collectionId: string;
  result: SearchResult;
  notes?: string;
  highlights?: string[];
  savedAt: Date;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  plan: "free" | "pro" | "enterprise";
  interests?: string[];
  recentSearches?: string[];
  savedCount: number;
  collectionsCount: number;
}

export interface TrendingTopic {
  id: string;
  title: string;
  description: string;
  resultCount: number;
  trend: "up" | "down" | "stable";
  trendPercentage?: number;
  tags: string[];
  icon?: string;
}

export interface StudyCard {
  id: string;
  type: "flashcard" | "quiz" | "note" | "summary";
  front?: string;
  back?: string;
  question?: string;
  options?: string[];
  answer?: string;
  content?: string;
  sourceId?: string;
}

export interface CitationFormat {
  apa: string;
  mla: string;
  chicago: string;
  harvard: string;
  bibtex: string;
}

export interface Feature {
  id: string;
  title: string;
  description: string;
  icon: string;
  gradient: string;
}

export interface PricingPlan {
  id: string;
  name: string;
  price: number;
  period: "month" | "year";
  description: string;
  features: string[];
  highlighted?: boolean;
  badge?: string;
}

export interface Testimonial {
  id: string;
  name: string;
  role: string;
  organization: string;
  content: string;
  avatar?: string;
  rating: number;
}
