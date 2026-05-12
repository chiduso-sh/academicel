"use client";

import React, { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { useRouter } from "next/navigation";
import { Sparkles, ArrowRight, BookOpen, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CTASection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  const router = useRouter();

  return (
    <section className="py-24 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-background via-primary/5 to-background" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[400px] w-[800px] rounded-full bg-primary/8 blur-[100px] pointer-events-none" />

      <div ref={ref} className="mx-auto max-w-4xl px-4 sm:px-6 text-center relative">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={isInView ? { opacity: 1, scale: 1 } : {}}
          transition={{ duration: 0.6 }}
          className="rounded-3xl border border-primary/20 bg-card/50 backdrop-blur-sm p-12 shadow-glow-sm"
        >
          {/* Icon */}
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-gradient shadow-glow-md mb-6 animate-float">
            <BookOpen className="h-8 w-8 text-white" />
          </div>

          <h2 className="text-4xl sm:text-5xl font-bold tracking-tight mb-4">
            Start researching{" "}
            <span className="text-gradient">smarter today</span>
          </h2>

          <p className="text-lg text-muted-foreground max-w-xl mx-auto mb-8">
            Join over 2.4 million researchers, students, and engineers who use Academicel
            to discover knowledge at the speed of thought.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button
              size="xl"
              variant="gradient"
              className="gap-2 w-full sm:w-auto shadow-glow-md"
              onClick={() => router.push("/search")}
            >
              <Sparkles className="h-5 w-5" />
              Start for Free
              <ArrowRight className="h-5 w-5" />
            </Button>
            <Button
              size="xl"
              variant="outline"
              className="gap-2 w-full sm:w-auto"
              onClick={() => router.push("/dashboard")}
            >
              <Zap className="h-5 w-5" />
              View Dashboard
            </Button>
          </div>

          <p className="text-sm text-muted-foreground mt-5">
            Free forever · No credit card · 5 searches instantly
          </p>

          {/* Trust indicators */}
          <div className="flex flex-wrap items-center justify-center gap-6 mt-8 pt-8 border-t border-border/50">
            {[
              "🔒 SOC 2 Type II",
              "⚡ 99.9% uptime SLA",
              "🌍 GDPR compliant",
              "🛡️ No data selling",
            ].map((item) => (
              <span key={item} className="text-xs text-muted-foreground">
                {item}
              </span>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
