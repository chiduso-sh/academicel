"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles, ChevronDown, ChevronUp, ArrowRight, RefreshCw,
  Copy, Check, Share2, MessageSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useSearchStore } from "@/store/useSearchStore";

interface AISummaryPanelProps {
  onFollowUp?: (q: string) => void;
}

export function AISummaryPanel({ onFollowUp }: AISummaryPanelProps) {
  const { aiSummary, followUpQuestions, relatedTopics, isStreaming, query } =
    useSearchStore();
  const [expanded, setExpanded] = useState(true);
  const [copied, setCopied] = useState(false);

  if (!aiSummary && !isStreaming) return null;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(aiSummary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const renderMarkdown = (text: string) => {
    return text.split("\n").map((line, i) => {
      if (line.startsWith("**") && line.endsWith("**")) {
        return (
          <p key={i} className="font-semibold text-foreground mt-3 mb-1">
            {line.slice(2, -2)}
          </p>
        );
      }
      if (line.match(/^\*\*.*\*\*/)) {
        const parts = line.split(/\*\*(.*?)\*\*/g);
        return (
          <p key={i} className="text-sm text-muted-foreground leading-relaxed">
            {parts.map((part, j) =>
              j % 2 === 1 ? (
                <strong key={j} className="text-foreground">
                  {part}
                </strong>
              ) : (
                part
              )
            )}
          </p>
        );
      }
      if (line.startsWith("- ") || line.match(/^\d+\./)) {
        return (
          <li key={i} className="text-sm text-muted-foreground ml-4 leading-relaxed">
            {line.replace(/^[-\d.]\s*/, "")}
          </li>
        );
      }
      if (line.trim() === "") return <br key={i} />;
      return (
        <p key={i} className="text-sm text-muted-foreground leading-relaxed">
          {line}
        </p>
      );
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl border border-primary/20 bg-primary/5 overflow-hidden mb-6"
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-primary/10">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-lg bg-brand-gradient flex items-center justify-center shadow-sm">
            <Sparkles className="h-3.5 w-3.5 text-white" />
          </div>
          <div>
            <span className="font-semibold text-sm">AI Research Summary</span>
            {isStreaming && (
              <span className="ml-2 text-xs text-primary animate-pulse">Generating...</span>
            )}
          </div>
          {!isStreaming && aiSummary && (
            <Badge variant="success" className="text-[10px]">
              Complete
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={handleCopy}
            className="h-7 w-7 flex items-center justify-center rounded-lg hover:bg-background text-muted-foreground hover:text-foreground transition-colors"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
          <button
            onClick={() => setExpanded(!expanded)}
            className="h-7 w-7 flex items-center justify-center rounded-lg hover:bg-background text-muted-foreground hover:text-foreground transition-colors"
          >
            {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: "auto" }}
            exit={{ height: 0 }}
            className="overflow-hidden"
          >
            <div className="p-4">
              {/* Summary text */}
              <div className="prose prose-sm max-w-none mb-4">
                {renderMarkdown(aiSummary)}
                {isStreaming && (
                  <span className="inline-block w-0.5 h-4 bg-primary animate-blink ml-0.5 align-middle" />
                )}
              </div>

              {/* Follow-up questions */}
              {followUpQuestions.length > 0 && (
                <div className="border-t border-primary/10 pt-4">
                  <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
                    Follow-up questions
                  </p>
                  <div className="space-y-1.5">
                    {followUpQuestions.map((q, i) => (
                      <button
                        key={i}
                        onClick={() => onFollowUp?.(q)}
                        className="flex items-center gap-2 w-full text-left text-sm p-2 rounded-lg hover:bg-background transition-colors text-muted-foreground hover:text-foreground group"
                      >
                        <ArrowRight className="h-3.5 w-3.5 text-primary shrink-0" />
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Related topics */}
              {relatedTopics.length > 0 && (
                <div className="border-t border-primary/10 pt-4 mt-4">
                  <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
                    Related topics
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {relatedTopics.map((topic) => (
                      <button
                        key={topic}
                        onClick={() => onFollowUp?.(topic)}
                        className="px-2.5 py-1 rounded-full border border-primary/20 bg-primary/5 text-xs text-primary hover:bg-primary/10 transition-colors"
                      >
                        {topic}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
