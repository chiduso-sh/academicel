"use client";

import React, { useState, useEffect } from "react";
import { motion, useInView } from "framer-motion";
import { useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Search, Sparkles, FileText, PlayCircle, ExternalLink,
  Download, BookmarkPlus, Star, Clock, Users, CheckCircle2, ArrowRight
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const demoQuery = "How do transformers work in deep learning?";

const demoResults = [
  {
    type: "paper",
    title: "Attention Is All You Need",
    authors: "Vaswani, Shazeer, Parmar et al.",
    source: "arXiv",
    year: "2017",
    citations: "90,412",
    readTime: "18 min",
    summary: "Introduces the Transformer architecture using self-attention mechanisms, replacing recurrent and convolutional networks entirely.",
    tags: ["Deep Learning", "NLP", "Attention"],
  },
  {
    type: "video",
    title: "But what is a GPT? Visual intro to transformers",
    authors: "3Blue1Brown",
    source: "YouTube",
    year: "2023",
    views: "4.2M",
    duration: "26:49",
    summary: "Visual, intuitive walkthrough of transformer architecture — from tokenization to multi-head attention.",
    tags: ["Visual", "Beginner-Friendly"],
  },
  {
    type: "paper",
    title: "BERT: Pre-training of Deep Bidirectional Transformers",
    authors: "Devlin, Chang, Lee, Toutanova",
    source: "Semantic Scholar",
    year: "2018",
    citations: "52,890",
    readTime: "14 min",
    summary: "BERT introduces bidirectional pre-training for language models, achieving state-of-the-art results on 11 NLP benchmarks.",
    tags: ["NLP", "Pre-training", "BERT"],
  },
];

const aiSummaryText = `Transformers are neural network architectures that rely entirely on **self-attention mechanisms** to compute representations of input sequences, without using recurrence or convolutions.

**Key Components:**
1. **Multi-Head Self-Attention** — Allows the model to attend to different parts of the sequence simultaneously
2. **Positional Encoding** — Injects sequence order information since attention is permutation-invariant
3. **Feed-Forward Layers** — Applied identically to each position after attention
4. **Layer Normalization** — Stabilizes training and improves convergence

The architecture processes all tokens in parallel, making it significantly faster to train than RNNs. This parallelism, combined with attention's ability to capture long-range dependencies, made transformers the foundation of modern LLMs like GPT, BERT, and Claude.`;

export function DemoSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  const router = useRouter();
  const [displayedText, setDisplayedText] = useState("");
  const [isTypingDone, setIsTypingDone] = useState(false);
  const [activeTab, setActiveTab] = useState<"all" | "papers" | "videos">("all");

  useEffect(() => {
    if (!isInView) return;
    let i = 0;
    const interval = setInterval(() => {
      if (i < aiSummaryText.length) {
        setDisplayedText(aiSummaryText.slice(0, i + 1));
        i++;
      } else {
        setIsTypingDone(true);
        clearInterval(interval);
      }
    }, 12);
    return () => clearInterval(interval);
  }, [isInView]);

  const filteredResults = demoResults.filter(
    (r) => activeTab === "all" || r.type === activeTab.slice(0, -1)
  );

  return (
    <section id="demo" className="py-24 bg-muted/20 relative overflow-hidden">
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />

      <div ref={ref} className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-sm mb-6">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <span className="text-muted-foreground">Live Demo</span>
          </div>
          <h2 className="text-4xl sm:text-5xl font-bold tracking-tight mb-4">
            See it in <span className="text-gradient">action</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Watch Academicel instantly research, summarize, and organize knowledge.
          </p>
        </motion.div>

        {/* Demo interface */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="rounded-2xl border border-border/50 bg-background shadow-card-hover overflow-hidden"
        >
          {/* Browser chrome */}
          <div className="border-b border-border/50 bg-muted/30 px-4 py-3 flex items-center gap-3">
            <div className="flex gap-1.5">
              <div className="h-3 w-3 rounded-full bg-red-400/60" />
              <div className="h-3 w-3 rounded-full bg-amber-400/60" />
              <div className="h-3 w-3 rounded-full bg-emerald-400/60" />
            </div>
            <div className="flex-1 flex items-center gap-2 bg-background/80 rounded-md px-3 py-1 max-w-sm mx-auto">
              <Search className="h-3 w-3 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">academicel.com/search</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-5 divide-y lg:divide-y-0 lg:divide-x divide-border/50">
            {/* AI Summary Panel */}
            <div className="lg:col-span-2 p-6 bg-muted/10">
              <div className="flex items-center gap-2 mb-4">
                <div className="h-7 w-7 rounded-lg bg-brand-gradient flex items-center justify-center">
                  <Sparkles className="h-3.5 w-3.5 text-white" />
                </div>
                <span className="font-semibold text-sm">AI Research Summary</span>
                {!isTypingDone && (
                  <div className="flex gap-0.5 ml-auto">
                    {[0, 1, 2].map((i) => (
                      <div
                        key={i}
                        className="h-1.5 w-1.5 rounded-full bg-primary animate-bounce"
                        style={{ animationDelay: `${i * 0.15}s` }}
                      />
                    ))}
                  </div>
                )}
                {isTypingDone && <CheckCircle2 className="h-4 w-4 text-emerald-500 ml-auto" />}
              </div>

              {/* Query */}
              <div className="flex items-center gap-2 p-3 rounded-lg bg-primary/5 border border-primary/10 mb-4">
                <Search className="h-3.5 w-3.5 text-primary shrink-0" />
                <span className="text-sm font-medium">{demoQuery}</span>
              </div>

              {/* AI text */}
              <div className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                {displayedText.split("**").map((part, i) =>
                  i % 2 === 1 ? (
                    <strong key={i} className="text-foreground font-semibold">
                      {part}
                    </strong>
                  ) : (
                    <span key={i}>{part}</span>
                  )
                )}
                {!isTypingDone && (
                  <span className="inline-block w-0.5 h-4 bg-primary animate-blink ml-0.5 align-middle" />
                )}
              </div>

              {/* Follow-up suggestions */}
              {isTypingDone && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="mt-4 space-y-2"
                >
                  <p className="text-xs font-medium text-muted-foreground mb-2">
                    Follow-up questions:
                  </p>
                  {[
                    "How does BERT differ from GPT?",
                    "What are the limitations of transformers?",
                    "Best resources to implement transformers from scratch?",
                  ].map((q) => (
                    <button
                      key={q}
                      className="flex items-center gap-2 w-full text-left text-xs p-2 rounded-lg hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
                    >
                      <ArrowRight className="h-3 w-3 text-primary shrink-0" />
                      {q}
                    </button>
                  ))}
                </motion.div>
              )}
            </div>

            {/* Results Panel */}
            <div className="lg:col-span-3 p-6">
              {/* Filter tabs */}
              <div className="flex items-center gap-2 mb-4">
                {(["all", "papers", "videos"] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors capitalize ${
                      activeTab === tab
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground hover:bg-accent"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
                <span className="ml-auto text-xs text-muted-foreground">
                  {demoResults.length} sources found
                </span>
              </div>

              {/* Result cards */}
              <div className="space-y-3">
                {filteredResults.map((result, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: 20 }}
                    animate={isInView ? { opacity: 1, x: 0 } : {}}
                    transition={{ delay: 0.4 + i * 0.1 }}
                    className="rounded-xl border border-border/50 p-4 hover:border-primary/20 hover:shadow-card transition-all duration-200 cursor-pointer group"
                  >
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div className="flex items-center gap-2">
                        {result.type === "video" ? (
                          <div className="h-6 w-6 rounded-md bg-red-500/10 flex items-center justify-center">
                            <PlayCircle className="h-3.5 w-3.5 text-red-500" />
                          </div>
                        ) : (
                          <div className="h-6 w-6 rounded-md bg-blue-500/10 flex items-center justify-center">
                            <FileText className="h-3.5 w-3.5 text-blue-500" />
                          </div>
                        )}
                        <Badge
                          variant={result.type === "video" ? "destructive" : "info"}
                          className="text-[10px]"
                        >
                          {result.source}
                        </Badge>
                      </div>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button className="h-6 w-6 rounded-md hover:bg-accent flex items-center justify-center">
                          <BookmarkPlus className="h-3.5 w-3.5 text-muted-foreground" />
                        </button>
                        <button className="h-6 w-6 rounded-md hover:bg-accent flex items-center justify-center">
                          <Download className="h-3.5 w-3.5 text-muted-foreground" />
                        </button>
                        <button className="h-6 w-6 rounded-md hover:bg-accent flex items-center justify-center">
                          <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
                        </button>
                      </div>
                    </div>

                    <h4 className="font-semibold text-sm mb-1 group-hover:text-primary transition-colors line-clamp-1">
                      {result.title}
                    </h4>
                    <p className="text-xs text-muted-foreground mb-2">{result.authors}</p>
                    <p className="text-xs text-muted-foreground line-clamp-2 mb-3">
                      {result.summary}
                    </p>

                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span>{result.year}</span>
                      {result.citations && (
                        <span className="flex items-center gap-1">
                          <Star className="h-3 w-3" />
                          {result.citations} citations
                        </span>
                      )}
                      {result.views && (
                        <span className="flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          {result.views}
                        </span>
                      )}
                      {result.readTime && (
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {result.readTime}
                        </span>
                      )}
                      {result.duration && (
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {result.duration}
                        </span>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.5, delay: 0.8 }}
          className="text-center mt-10"
        >
          <Button
            size="lg"
            variant="gradient"
            className="gap-2"
            onClick={() => router.push("/search")}
          >
            <Sparkles className="h-4 w-4" />
            Try It Yourself — It&apos;s Free
            <ArrowRight className="h-4 w-4" />
          </Button>
          <p className="text-sm text-muted-foreground mt-3">
            No sign-up required for 5 free searches
          </p>
        </motion.div>
      </div>
    </section>
  );
}
