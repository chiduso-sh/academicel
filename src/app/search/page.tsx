"use client";

import React, { useEffect, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  BookOpen, Sparkles, TrendingUp, Clock, Database, Zap,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { SearchBar } from "@/components/search/SearchBar";
import { AISummaryPanel } from "@/components/search/AISummaryPanel";
import { ResultCard } from "@/components/search/ResultCard";
import { SearchFilters } from "@/components/search/SearchFilters";
import { ResultsSkeleton } from "@/components/search/ResultsSkeleton";
import { AIChat } from "@/components/ai/AIChat";
import { Badge } from "@/components/ui/badge";
import { useSearchStore } from "@/store/useSearchStore";
import { TRENDING_TOPICS } from "@/lib/constants";
import type { SearchResult } from "@/types";

function SearchPageContent() {
  const searchParams = useSearchParams();
  const query = searchParams.get("q");

  const {
    results,
    isLoading,
    aiSummary,
    setResults,
    setLoading,
    setAiSummary,
    setFollowUpQuestions,
    setRelatedTopics,
    setTotalCount,
    setStreaming,
    resetSearch,
    addRecentSearch,
    filters,
    query: storedQuery,
    setQuery,
  } = useSearchStore();

  const doSearch = useCallback(
    async (q: string) => {
      if (!q.trim()) return;
      resetSearch();
      setLoading(true);
      setQuery(q);
      addRecentSearch(q);

      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
        if (!res.ok) throw new Error("Search failed");
        const data = await res.json();
        setResults(data.results || []);
        setAiSummary(data.aiSummary || "");
        setFollowUpQuestions(data.followUpQuestions || []);
        setRelatedTopics(data.relatedTopics || []);
        setTotalCount(data.totalCount || 0);
      } catch (err) {
        console.error("Search error:", err);
      } finally {
        setLoading(false);
      }
    },
    [resetSearch, setLoading, setQuery, addRecentSearch, setResults, setAiSummary, setFollowUpQuestions, setRelatedTopics, setTotalCount]
  );

  useEffect(() => {
    if (query) doSearch(query);
  }, [query, doSearch]);

  const handleFollowUp = (q: string) => {
    window.location.href = `/search?q=${encodeURIComponent(q)}`;
  };

  const filteredResults = results.filter((r) => {
    if (filters.sourceTypes && filters.sourceTypes.length > 0) {
      if (!filters.sourceTypes.includes(r.sourceType)) return false;
    }
    return true;
  });

  const hasQuery = Boolean(query);

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Navbar />

      {/* Search header */}
      <div className="sticky top-16 z-40 border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-3 flex flex-col gap-3">
          <SearchBar onSearch={(q) => (window.location.href = `/search?q=${encodeURIComponent(q)}`)} />
          {hasQuery && <SearchFilters />}
        </div>
      </div>

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 py-6">
        {/* Empty state — no query yet */}
        {!hasQuery && !isLoading && (
          <EmptySearchState onSearch={handleFollowUp} />
        )}

        {/* Loading state */}
        {isLoading && (
          <div className="max-w-3xl mx-auto">
            <SearchingIndicator query={query || ""} />
            <div className="mt-6">
              <ResultsSkeleton />
            </div>
          </div>
        )}

        {/* Results */}
        {hasQuery && !isLoading && (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Main content */}
            <div className="lg:col-span-3 space-y-4">
              {/* Result count */}
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  <span className="font-semibold text-foreground">{filteredResults.length}</span>{" "}
                  results for{" "}
                  <span className="font-semibold text-foreground">&ldquo;{query}&rdquo;</span>
                </p>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Zap className="h-3.5 w-3.5 text-primary" />
                  <span>AI-powered</span>
                </div>
              </div>

              {/* AI Summary */}
              <AISummaryPanel onFollowUp={handleFollowUp} />

              {/* Result cards */}
              <AnimatePresence mode="popLayout">
                {filteredResults.map((result, i) => (
                  <ResultCard
                    key={result.id}
                    result={result}
                    index={i}
                    onCite={() => {}}
                  />
                ))}
              </AnimatePresence>

              {filteredResults.length === 0 && !isLoading && (
                <div className="text-center py-16 text-muted-foreground">
                  <Database className="h-12 w-12 mx-auto mb-4 opacity-30" />
                  <p className="font-medium mb-1">No results found</p>
                  <p className="text-sm">Try a different query or adjust the filters</p>
                </div>
              )}
            </div>

            {/* Sidebar */}
            <div className="hidden lg:block lg:col-span-1 space-y-4">
              <SearchSidebar onSearch={handleFollowUp} />
            </div>
          </div>
        )}
      </main>

      {/* Floating AI Chat */}
      <AIChat />
    </div>
  );
}

function SearchingIndicator({ query }: { query: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center gap-3 px-4 py-3 rounded-xl border border-primary/10 bg-primary/5 mb-2"
    >
      <div className="h-7 w-7 rounded-lg bg-brand-gradient flex items-center justify-center shrink-0">
        <Sparkles className="h-3.5 w-3.5 text-white" />
      </div>
      <div>
        <p className="text-sm font-medium">
          Searching across academic databases for <span className="text-primary">&ldquo;{query}&rdquo;</span>
        </p>
        <p className="text-xs text-muted-foreground">
          arXiv · Semantic Scholar · YouTube · CrossRef
        </p>
      </div>
      <div className="flex gap-1 ml-auto">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-1.5 w-1.5 rounded-full bg-primary animate-bounce"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </div>
    </motion.div>
  );
}

function EmptySearchState({ onSearch }: { onSearch: (q: string) => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-3xl mx-auto py-12"
    >
      {/* Welcome */}
      <div className="text-center mb-12">
        <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-gradient shadow-glow-sm mb-4">
          <BookOpen className="h-8 w-8 text-white" />
        </div>
        <h2 className="text-2xl font-bold mb-2">What would you like to research?</h2>
        <p className="text-muted-foreground">
          Ask any research question to discover papers, articles, and videos
        </p>
      </div>

      {/* Trending topics */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="h-4 w-4 text-primary" />
          <h3 className="font-semibold text-sm">Trending Research Topics</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {TRENDING_TOPICS.slice(0, 6).map((topic) => (
            <button
              key={topic.id}
              onClick={() => onSearch(topic.title)}
              className="flex items-start gap-3 p-4 rounded-xl border border-border/50 bg-card hover:border-primary/20 hover:shadow-card hover:bg-accent/50 transition-all duration-200 text-left group"
            >
              <span className="text-2xl shrink-0">{topic.icon}</span>
              <div className="min-w-0">
                <p className="font-semibold text-sm group-hover:text-primary transition-colors">
                  {topic.title}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                  {topic.description}
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-[10px] text-muted-foreground">
                    {topic.resultCount.toLocaleString()} papers
                  </span>
                  {topic.trendPercentage && (
                    <Badge variant="success" className="text-[10px] h-4 px-1.5">
                      +{topic.trendPercentage}%
                    </Badge>
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

function SearchSidebar({ onSearch }: { onSearch: (q: string) => void }) {
  const { recentSearches } = useSearchStore();

  return (
    <div className="space-y-4 sticky top-36">
      {/* Recent searches */}
      {recentSearches.length > 0 && (
        <div className="rounded-xl border border-border/50 bg-card p-4">
          <div className="flex items-center gap-2 mb-3">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <h4 className="font-semibold text-sm">Recent Searches</h4>
          </div>
          <div className="space-y-1">
            {recentSearches.slice(0, 5).map((s) => (
              <button
                key={s}
                onClick={() => onSearch(s)}
                className="w-full text-left text-xs px-2 py-1.5 rounded-lg hover:bg-accent transition-colors text-muted-foreground hover:text-foreground truncate block"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Trending */}
      <div className="rounded-xl border border-border/50 bg-card p-4">
        <div className="flex items-center gap-2 mb-3">
          <TrendingUp className="h-4 w-4 text-primary" />
          <h4 className="font-semibold text-sm">Trending</h4>
        </div>
        <div className="space-y-2">
          {TRENDING_TOPICS.slice(0, 5).map((topic) => (
            <button
              key={topic.id}
              onClick={() => onSearch(topic.title)}
              className="flex items-center gap-2 w-full text-left hover:text-primary transition-colors"
            >
              <span className="text-sm">{topic.icon}</span>
              <span className="text-xs text-muted-foreground hover:text-foreground transition-colors truncate">
                {topic.title}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Source info */}
      <div className="rounded-xl border border-border/50 bg-card p-4">
        <div className="flex items-center gap-2 mb-3">
          <Database className="h-4 w-4 text-muted-foreground" />
          <h4 className="font-semibold text-sm">Data Sources</h4>
        </div>
        <div className="space-y-2">
          {[
            { name: "arXiv", count: "2.4M papers", color: "bg-blue-500" },
            { name: "Semantic Scholar", count: "200M papers", color: "bg-violet-500" },
            { name: "YouTube", count: "Videos", color: "bg-red-500" },
            { name: "CrossRef", count: "150M DOIs", color: "bg-emerald-500" },
          ].map(({ name, count, color }) => (
            <div key={name} className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className={`h-2 w-2 rounded-full ${color}`} />
                <span className="text-xs text-muted-foreground">{name}</span>
              </div>
              <span className="text-[10px] text-muted-foreground">{count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={
      <div className="flex flex-col min-h-screen">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <div className="flex gap-1">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-2 w-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
            ))}
          </div>
        </div>
      </div>
    }>
      <SearchPageContent />
    </Suspense>
  );
}
