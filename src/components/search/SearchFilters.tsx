"use client";

import React from "react";
import { SlidersHorizontal, X, FileText, PlayCircle, Globe, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useSearchStore } from "@/store/useSearchStore";
import type { SourceType } from "@/types";
import { cn } from "@/lib/utils";

const sourceTypes: { type: SourceType; label: string; icon: React.ElementType; color: string }[] = [
  { type: "paper", label: "Papers", icon: FileText, color: "text-blue-500" },
  { type: "article", label: "Articles", icon: Globe, color: "text-green-500" },
  { type: "video", label: "Videos", icon: PlayCircle, color: "text-red-500" },
  { type: "blog", label: "Blogs", icon: BookOpen, color: "text-amber-500" },
  { type: "docs", label: "Docs", icon: BookOpen, color: "text-purple-500" },
];

const sortOptions = [
  { value: "relevance", label: "Relevance" },
  { value: "date", label: "Most Recent" },
  { value: "citations", label: "Most Cited" },
  { value: "readTime", label: "Quick Reads" },
] as const;

export function SearchFilters() {
  const { filters, setFilters } = useSearchStore();

  const toggleSourceType = (type: SourceType) => {
    const current = filters.sourceTypes || [];
    const updated = current.includes(type)
      ? current.filter((t) => t !== type)
      : [...current, type];
    setFilters({ sourceTypes: updated.length > 0 ? updated : undefined });
  };

  const activeCount = [
    filters.sourceTypes?.length,
    filters.dateRange,
    filters.minCitations,
  ].filter(Boolean).length;

  return (
    <div className="flex flex-wrap items-center gap-2 py-3 border-b border-border/50">
      {/* Filter icon */}
      <div className="flex items-center gap-1.5 text-sm text-muted-foreground mr-1">
        <SlidersHorizontal className="h-4 w-4" />
        <span className="hidden sm:block">Filter:</span>
        {activeCount > 0 && (
          <Badge variant="default" className="text-[10px] h-4 px-1.5">
            {activeCount}
          </Badge>
        )}
      </div>

      {/* Source type toggles */}
      {sourceTypes.map(({ type, label, icon: Icon, color }) => {
        const active = filters.sourceTypes?.includes(type);
        return (
          <button
            key={type}
            onClick={() => toggleSourceType(type)}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-medium transition-all duration-200",
              active
                ? "border-primary bg-primary/10 text-primary"
                : "border-border/60 text-muted-foreground hover:border-primary/30 hover:text-foreground bg-background"
            )}
          >
            <Icon className={cn("h-3 w-3", active ? "text-primary" : color)} />
            {label}
          </button>
        );
      })}

      <div className="h-4 w-px bg-border mx-1" />

      {/* Sort */}
      <div className="flex items-center gap-1">
        {sortOptions.map((opt) => (
          <button
            key={opt.value}
            onClick={() => setFilters({ sortBy: opt.value })}
            className={cn(
              "px-3 py-1 rounded-full border text-xs font-medium transition-all duration-200",
              filters.sortBy === opt.value
                ? "border-primary bg-primary/10 text-primary"
                : "border-border/60 text-muted-foreground hover:border-primary/30 hover:text-foreground bg-background"
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Clear filters */}
      {activeCount > 0 && (
        <button
          onClick={() => setFilters({ sourceTypes: undefined, dateRange: undefined, minCitations: undefined, sortBy: undefined })}
          className="flex items-center gap-1 px-2 py-1 rounded-full text-xs text-destructive hover:bg-destructive/5 transition-colors ml-auto"
        >
          <X className="h-3 w-3" />
          Clear
        </button>
      )}
    </div>
  );
}
