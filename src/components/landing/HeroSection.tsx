"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  ArrowRight,
  Sparkles,
  BookOpen,
  FileText,
  PlayCircle,
  Zap,
  Star,
  Users,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SAMPLE_PROMPTS } from "@/lib/constants";
import { useSearchStore } from "@/store/useSearchStore";

const stats = [
  { value: "50M+", label: "Papers indexed", icon: FileText },
  { value: "2.4M+", label: "Active researchers", icon: Users },
  { value: "98%", label: "Search accuracy", icon: Star },
  { value: "< 2s", label: "Average response", icon: Zap },
];

const floatingCards = [
  {
    icon: "🧠",
    title: "AI Summary",
    desc: "Transformers use self-attention...",
    color: "from-blue-500/20 to-violet-500/20",
    delay: 0,
  },
  {
    icon: "📄",
    title: "Attention Is All You Need",
    desc: "Vaswani et al. • 2017 • 90k citations",
    color: "from-emerald-500/20 to-teal-500/20",
    delay: 1.5,
  },
  {
    icon: "🎬",
    title: "3Blue1Brown — Neural Nets",
    desc: "2.4M views • 26 min • AI/ML",
    color: "from-red-500/20 to-rose-500/20",
    delay: 3,
  },
];

export function HeroSection() {
  const router = useRouter();
  const { setQuery, addRecentSearch } = useSearchStore();
  const [inputValue, setInputValue] = useState("");
  const [currentPromptIndex, setCurrentPromptIndex] = useState(0);
  const [isTyping, setIsTyping] = useState(false);
  const [placeholder, setPlaceholder] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const typingRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Animated placeholder typing effect
  useEffect(() => {
    let charIndex = 0;
    let promptIndex = 0;
    let isDeleting = false;
    let currentText = "";

    const type = () => {
      const currentPrompt = SAMPLE_PROMPTS[promptIndex % SAMPLE_PROMPTS.length];

      if (!isDeleting) {
        currentText = currentPrompt.slice(0, charIndex + 1);
        charIndex++;
        if (charIndex === currentPrompt.length) {
          isDeleting = true;
          typingRef.current = setTimeout(type, 2500);
          return;
        }
      } else {
        currentText = currentPrompt.slice(0, charIndex - 1);
        charIndex--;
        if (charIndex === 0) {
          isDeleting = false;
          promptIndex++;
        }
      }

      setPlaceholder(currentText);
      typingRef.current = setTimeout(type, isDeleting ? 30 : 50);
    };

    typingRef.current = setTimeout(type, 1000);
    return () => {
      if (typingRef.current) clearTimeout(typingRef.current);
    };
  }, []);

  const handleSearch = (query?: string) => {
    const q = query || inputValue;
    if (!q.trim()) {
      inputRef.current?.focus();
      return;
    }
    setQuery(q);
    addRecentSearch(q);
    router.push(`/search?q=${encodeURIComponent(q)}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSearch();
  };

  return (
    <section className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden pt-16">
      {/* Animated background */}
      <div className="absolute inset-0 bg-grid opacity-50" />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-background" />

      {/* Gradient orbs */}
      <div className="absolute top-1/4 left-1/4 h-[500px] w-[500px] rounded-full bg-brand-600/10 blur-[120px] orb-1 pointer-events-none" />
      <div className="absolute top-1/3 right-1/4 h-[400px] w-[400px] rounded-full bg-violet-600/10 blur-[100px] orb-2 pointer-events-none" />
      <div className="absolute bottom-1/4 left-1/2 h-[300px] w-[300px] rounded-full bg-purple-600/8 blur-[80px] orb-3 pointer-events-none" />

      <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 text-center">
        {/* Announcement badge */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex mb-8"
        >
          <div className="flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-sm">
            <span className="flex h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-muted-foreground">
              Introducing{" "}
              <span className="font-semibold text-foreground">AI Research Agents</span>
            </span>
            <ArrowRight className="h-3.5 w-3.5 text-primary" />
          </div>
        </motion.div>

        {/* Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.05] mb-6"
        >
          Research Smarter{" "}
          <br />
          <span className="text-gradient">with AI Superpowers</span>
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed"
        >
          Ask any research question and instantly discover papers, articles, videos, and
          insights from millions of academic sources — all summarized by AI.
        </motion.p>

        {/* Search input */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="relative max-w-2xl mx-auto mb-6"
        >
          <div className="relative flex items-center rounded-2xl border border-border/60 bg-background/80 backdrop-blur-sm shadow-card-hover hover:shadow-glow-sm focus-within:shadow-glow-md focus-within:border-primary/40 transition-all duration-300">
            <div className="flex items-center justify-center pl-4 pr-3">
              <Sparkles className="h-5 w-5 text-primary" />
            </div>
            <input
              ref={inputRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              className="flex-1 bg-transparent py-4 pr-2 text-base text-foreground placeholder:text-muted-foreground/70 focus:outline-none"
              placeholder={placeholder || "Ask anything..."}
              aria-label="Research query"
            />
            <div className="pr-2">
              <Button
                onClick={() => handleSearch()}
                size="lg"
                className="rounded-xl gap-2"
              >
                <Search className="h-4 w-4" />
                <span className="hidden sm:block">Search</span>
              </Button>
            </div>
          </div>

          {/* Powered by indicator */}
          <div className="flex items-center justify-center gap-1.5 mt-2">
            <span className="text-xs text-muted-foreground">Powered by</span>
            <span className="text-xs font-medium text-foreground">Claude AI</span>
            <span className="text-muted-foreground/50">·</span>
            <span className="text-xs text-muted-foreground">arXiv</span>
            <span className="text-muted-foreground/50">·</span>
            <span className="text-xs text-muted-foreground">Semantic Scholar</span>
            <span className="text-muted-foreground/50">·</span>
            <span className="text-xs text-muted-foreground">YouTube</span>
          </div>
        </motion.div>

        {/* Sample prompts */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="flex flex-wrap justify-center gap-2 mb-14"
        >
          {SAMPLE_PROMPTS.slice(0, 4).map((prompt, i) => (
            <button
              key={i}
              onClick={() => handleSearch(prompt)}
              className="px-3 py-1.5 rounded-full border border-border/60 bg-background/60 text-xs text-muted-foreground hover:text-foreground hover:border-primary/30 hover:bg-accent transition-all duration-200 backdrop-blur-sm"
            >
              {prompt}
            </button>
          ))}
        </motion.div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.5 }}
          className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-8 mb-16"
        >
          {stats.map(({ value, label, icon: Icon }, i) => (
            <motion.div
              key={label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 + i * 0.1 }}
              className="flex flex-col items-center"
            >
              <div className="flex items-center gap-1.5 mb-1">
                <Icon className="h-4 w-4 text-primary" />
                <span className="text-2xl font-bold text-gradient">{value}</span>
              </div>
              <span className="text-xs text-muted-foreground">{label}</span>
            </motion.div>
          ))}
        </motion.div>
      </div>

      {/* Floating preview cards */}
      <div className="relative z-10 w-full max-w-5xl mx-auto px-4 pb-16">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {floatingCards.map((card, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.7 + i * 0.15 }}
              whileHover={{ y: -4, transition: { duration: 0.2 } }}
              className={`rounded-xl border border-border/40 bg-gradient-to-br ${card.color} backdrop-blur-sm p-4 cursor-pointer hover:border-primary/20 transition-colors`}
            >
              <div className="flex items-start gap-3">
                <span className="text-2xl">{card.icon}</span>
                <div className="min-w-0">
                  <p className="font-medium text-sm text-foreground truncate">{card.title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5 truncate">{card.desc}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Scroll indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.5 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
      >
        <span className="text-xs text-muted-foreground">Scroll to explore</span>
        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
          className="h-5 w-3 rounded-full border border-border flex items-start justify-center pt-1"
        >
          <div className="h-1.5 w-0.5 rounded-full bg-muted-foreground" />
        </motion.div>
      </motion.div>
    </section>
  );
}
