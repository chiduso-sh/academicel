"use client";

import React, { useState, useRef, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Search, X, Clock, TrendingUp, ArrowRight, Sparkles, Mic } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSearchStore } from "@/store/useSearchStore";
import { SAMPLE_PROMPTS } from "@/lib/constants";

export function SearchBar({ onSearch }: { onSearch?: (q: string) => void }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { query, setQuery, recentSearches, addRecentSearch, clearRecentSearches } =
    useSearchStore();

  const [value, setValue] = useState(searchParams.get("q") || query || "");
  const [focused, setFocused] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Keep the input in step with ?q= when the URL changes (back/forward, a new
  // search). Adjusting state during render avoids a setState-in-effect loop.
  const urlQuery = searchParams.get("q");
  const [syncedQuery, setSyncedQuery] = useState(urlQuery);
  if (urlQuery !== syncedQuery) {
    setSyncedQuery(urlQuery);
    if (urlQuery) setValue(urlQuery);
  }

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleSearch = (q?: string) => {
    const searchQ = q || value;
    if (!searchQ.trim()) return;
    setQuery(searchQ);
    addRecentSearch(searchQ);
    setShowSuggestions(false);
    if (onSearch) {
      onSearch(searchQ);
    } else {
      router.push(`/search?q=${encodeURIComponent(searchQ)}`);
    }
  };

  const suggestions = value.trim()
    ? SAMPLE_PROMPTS.filter((p) =>
        p.toLowerCase().includes(value.toLowerCase())
      ).slice(0, 4)
    : [];

  const showDropdown = showSuggestions && focused && (recentSearches.length > 0 || suggestions.length > 0 || !value);

  return (
    <div ref={containerRef} className="relative w-full max-w-3xl">
      <div
        className={`flex items-center rounded-2xl border transition-all duration-300 bg-background ${
          focused
            ? "border-primary/40 shadow-glow-sm"
            : "border-border hover:border-primary/20 shadow-card"
        }`}
      >
        <div className="flex items-center justify-center px-4">
          <Sparkles className="h-5 w-5 text-primary" />
        </div>

        <input
          ref={inputRef}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setShowSuggestions(true);
          }}
          onFocus={() => {
            setFocused(true);
            setShowSuggestions(true);
          }}
          onBlur={() => setFocused(false)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleSearch();
            if (e.key === "Escape") {
              setShowSuggestions(false);
              inputRef.current?.blur();
            }
          }}
          placeholder="Ask any research question..."
          className="flex-1 py-3.5 bg-transparent text-base text-foreground placeholder:text-muted-foreground/70 focus:outline-none"
        />

        <div className="flex items-center gap-1 pr-2">
          {value && (
            <button
              onClick={() => { setValue(""); inputRef.current?.focus(); }}
              className="h-7 w-7 flex items-center justify-center rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <Button
            size="sm"
            onClick={() => handleSearch()}
            className="gap-1.5 rounded-xl"
          >
            <Search className="h-3.5 w-3.5" />
            Search
          </Button>
        </div>
      </div>

      {/* Dropdown */}
      <AnimatePresence>
        {showDropdown && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute top-full left-0 right-0 mt-2 rounded-xl border border-border bg-popover shadow-card-hover z-50 overflow-hidden"
          >
            {/* Suggestions from input */}
            {suggestions.length > 0 && (
              <div className="p-2">
                <p className="px-3 py-1.5 text-[11px] font-medium text-muted-foreground uppercase tracking-wide">
                  Suggestions
                </p>
                {suggestions.map((s) => (
                  <button
                    key={s}
                    onMouseDown={() => { setValue(s); handleSearch(s); }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-accent text-sm text-left transition-colors"
                  >
                    <Search className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span className="text-foreground">{s}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground ml-auto" />
                  </button>
                ))}
              </div>
            )}

            {/* Recent searches */}
            {!value && recentSearches.length > 0 && (
              <div className="p-2 border-t border-border/50">
                <div className="flex items-center justify-between px-3 py-1.5">
                  <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">
                    Recent
                  </p>
                  <button
                    onMouseDown={clearRecentSearches}
                    className="text-[11px] text-primary hover:underline"
                  >
                    Clear
                  </button>
                </div>
                {recentSearches.slice(0, 5).map((s) => (
                  <button
                    key={s}
                    onMouseDown={() => { setValue(s); handleSearch(s); }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-accent text-sm text-left transition-colors"
                  >
                    <Clock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span className="text-foreground">{s}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Trending */}
            {!value && (
              <div className="p-2 border-t border-border/50">
                <p className="px-3 py-1.5 text-[11px] font-medium text-muted-foreground uppercase tracking-wide">
                  Trending Now
                </p>
                {SAMPLE_PROMPTS.slice(4, 7).map((s) => (
                  <button
                    key={s}
                    onMouseDown={() => { setValue(s); handleSearch(s); }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-accent text-sm text-left transition-colors"
                  >
                    <TrendingUp className="h-3.5 w-3.5 text-primary shrink-0" />
                    <span className="text-foreground">{s}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground ml-auto" />
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
