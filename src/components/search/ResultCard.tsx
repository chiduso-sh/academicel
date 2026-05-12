"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  FileText, PlayCircle, Globe, BookOpen, ExternalLink, Download,
  BookmarkPlus, BookmarkCheck, Star, Clock, Users, Quote,
  ChevronDown, ChevronUp, Sparkles, Copy, Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { SearchResult } from "@/types";
import { cn, formatDate, formatNumber, truncate } from "@/lib/utils";
import { useSearchStore } from "@/store/useSearchStore";

interface ResultCardProps {
  result: SearchResult;
  index: number;
  onCite?: (result: SearchResult) => void;
}

const sourceIcons: Record<string, React.ElementType> = {
  paper: FileText,
  article: Globe,
  video: PlayCircle,
  blog: BookOpen,
  docs: BookOpen,
  lecture: BookOpen,
};

const sourceBadgeVariants: Record<string, "info" | "destructive" | "success" | "warning" | "default"> = {
  paper: "info",
  article: "success",
  video: "destructive",
  blog: "warning",
  docs: "default",
  lecture: "default",
};

export function ResultCard({ result, index, onCite }: ResultCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const { saveResource, collections, createCollection } = useSearchStore();

  const Icon = sourceIcons[result.sourceType] || Globe;
  const badgeVariant = sourceBadgeVariants[result.sourceType] || "default";

  const handleSave = () => {
    if (collections.length === 0) createCollection("My Research");
    const collectionId = collections[0]?.id || "default";
    saveResource(collectionId, result);
    setSaved(true);
  };

  const handleCopy = async () => {
    const text = `${result.title} — ${result.authors.map((a) => a.name).join(", ")} (${result.publishedDate ? new Date(result.publishedDate).getFullYear() : "n.d."})`;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.05 }}
      className="group rounded-xl border border-border/50 bg-card p-5 hover:border-primary/20 hover:shadow-card-hover transition-all duration-300"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <div
            className={cn(
              "h-6 w-6 rounded-md flex items-center justify-center shrink-0",
              result.sourceType === "video"
                ? "bg-red-500/10"
                : result.sourceType === "paper"
                ? "bg-blue-500/10"
                : "bg-muted"
            )}
          >
            <Icon
              className={cn(
                "h-3.5 w-3.5",
                result.sourceType === "video"
                  ? "text-red-500"
                  : result.sourceType === "paper"
                  ? "text-blue-500"
                  : "text-muted-foreground"
              )}
            />
          </div>
          <Badge variant={badgeVariant} className="text-[10px]">
            {result.source}
          </Badge>
          {result.sourceType === "paper" && (
            <Badge variant="outline" className="text-[10px]">
              {result.sourceType}
            </Badge>
          )}
          {result.tags?.slice(0, 2).map((tag) => (
            <Badge key={tag} variant="secondary" className="text-[10px]">
              {tag}
            </Badge>
          ))}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={handleCopy}
            className="h-7 w-7 flex items-center justify-center rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
            title="Copy citation"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
          {onCite && (
            <button
              onClick={() => onCite(result)}
              className="h-7 w-7 flex items-center justify-center rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
              title="Cite"
            >
              <Quote className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            onClick={handleSave}
            className={cn(
              "h-7 w-7 flex items-center justify-center rounded-lg hover:bg-accent transition-colors",
              saved ? "text-primary" : "text-muted-foreground hover:text-foreground"
            )}
            title={saved ? "Saved" : "Save"}
          >
            {saved ? <BookmarkCheck className="h-3.5 w-3.5" /> : <BookmarkPlus className="h-3.5 w-3.5" />}
          </button>
          {result.pdfUrl && (
            <a
              href={result.pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-7 w-7 flex items-center justify-center rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
              title="Download PDF"
            >
              <Download className="h-3.5 w-3.5" />
            </a>
          )}
          <a
            href={result.url}
            target="_blank"
            rel="noopener noreferrer"
            className="h-7 w-7 flex items-center justify-center rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
            title="Open source"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {/* Video thumbnail */}
      {result.sourceType === "video" && result.thumbnailUrl && (
        <div className="mb-3 rounded-lg overflow-hidden bg-muted aspect-video max-w-xs">
          <img
            src={result.thumbnailUrl}
            alt={result.title}
            className="w-full h-full object-cover"
          />
        </div>
      )}

      {/* Title */}
      <h3 className="font-semibold text-base mb-1.5 group-hover:text-primary transition-colors leading-snug line-clamp-2">
        <a href={result.url} target="_blank" rel="noopener noreferrer">
          {result.title}
        </a>
      </h3>

      {/* Authors */}
      <p className="text-sm text-muted-foreground mb-2">
        {result.authors.map((a) => a.name).join(", ")}
        {result.venue && (
          <span className="text-primary/70"> · {result.venue}</span>
        )}
      </p>

      {/* AI Summary */}
      {result.summary && (
        <div className="mb-3">
          <div className="flex items-center gap-1.5 mb-1.5">
            <Sparkles className="h-3 w-3 text-primary" />
            <span className="text-xs font-medium text-primary">AI Summary</span>
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {expanded ? result.summary : truncate(result.summary, 200)}
          </p>
          {result.summary.length > 200 && (
            <button
              onClick={() => setExpanded(!expanded)}
              className="flex items-center gap-1 text-xs text-primary hover:underline mt-1"
            >
              {expanded ? (
                <>Less <ChevronUp className="h-3 w-3" /></>
              ) : (
                <>More <ChevronDown className="h-3 w-3" /></>
              )}
            </button>
          )}
        </div>
      )}

      {/* Meta */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {result.publishedDate && (
          <span>{formatDate(result.publishedDate)}</span>
        )}
        {result.citationCount !== undefined && (
          <span className="flex items-center gap-1">
            <Star className="h-3 w-3" />
            {formatNumber(result.citationCount)} citations
          </span>
        )}
        {result.readingTimeMinutes && (
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {result.readingTimeMinutes} min read
          </span>
        )}
        {result.viewCount && (
          <span className="flex items-center gap-1">
            <Users className="h-3 w-3" />
            {formatNumber(result.viewCount)} views
          </span>
        )}
        {result.duration && (
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {result.duration}
          </span>
        )}
        {result.doi && (
          <a
            href={`https://doi.org/${result.doi}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline"
          >
            DOI: {result.doi}
          </a>
        )}
      </div>
    </motion.div>
  );
}
