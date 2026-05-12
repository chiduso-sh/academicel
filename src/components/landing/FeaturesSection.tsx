"use client";

import React, { useRef } from "react";
import { motion, useInView } from "framer-motion";
import {
  Bot, Search, Download, PlayCircle, Quote, FolderOpen,
  Zap, Brain, ArrowRight,
} from "lucide-react";
import { FEATURES } from "@/lib/constants";

const iconMap: Record<string, React.ElementType> = {
  "🤖": Bot,
  "🔍": Search,
  "📄": Download,
  "🎬": PlayCircle,
  "📝": Quote,
  "🗂️": FolderOpen,
  "⚡": Zap,
  "🧠": Brain,
};

const gradientMap: Record<string, string> = {
  "from-blue-500 to-violet-600": "from-blue-500 to-violet-600",
  "from-violet-500 to-purple-600": "from-violet-500 to-purple-600",
  "from-emerald-500 to-teal-600": "from-emerald-500 to-teal-600",
  "from-red-500 to-rose-600": "from-red-500 to-rose-600",
  "from-amber-500 to-orange-600": "from-amber-500 to-orange-600",
  "from-pink-500 to-rose-600": "from-pink-500 to-rose-600",
  "from-yellow-500 to-amber-600": "from-yellow-500 to-amber-600",
  "from-indigo-500 to-blue-600": "from-indigo-500 to-blue-600",
};

export function FeaturesSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section id="features" className="py-24 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 bg-dot opacity-30" />
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />

      <div ref={ref} className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* Section header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-sm mb-6">
            <Zap className="h-3.5 w-3.5 text-primary" />
            <span className="text-muted-foreground">
              Powerful Features
            </span>
          </div>
          <h2 className="text-4xl sm:text-5xl font-bold tracking-tight mb-4">
            Everything you need to{" "}
            <span className="text-gradient">research faster</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Academicel combines the best AI models, academic databases, and research tools
            into one beautifully designed platform.
          </p>
        </motion.div>

        {/* Features grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {FEATURES.map((feature, i) => {
            const Icon = iconMap[feature.icon] || Brain;
            const gradient = gradientMap[feature.gradient] || feature.gradient;

            return (
              <motion.div
                key={feature.id}
                initial={{ opacity: 0, y: 30 }}
                animate={isInView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.5, delay: i * 0.07 }}
                whileHover={{ y: -4, transition: { duration: 0.2 } }}
                className={`group relative rounded-2xl border border-border/50 bg-card p-6 cursor-pointer hover:border-primary/20 hover:shadow-card-hover transition-all duration-300 ${
                  i === 0 ? "md:col-span-2 lg:col-span-2" : ""
                }`}
              >
                {/* Icon */}
                <div
                  className={`mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${gradient} shadow-sm`}
                >
                  <Icon className="h-5 w-5 text-white" />
                </div>

                {/* Content */}
                <h3 className="font-semibold text-base mb-2 group-hover:text-primary transition-colors">
                  {feature.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {feature.description}
                </p>

                {/* Arrow */}
                <div className="mt-4 flex items-center gap-1 text-xs text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                  <span>Learn more</span>
                  <ArrowRight className="h-3 w-3" />
                </div>

                {/* Decorative gradient */}
                <div
                  className={`absolute inset-0 rounded-2xl bg-gradient-to-br ${gradient} opacity-0 group-hover:opacity-[0.03] transition-opacity pointer-events-none`}
                />
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
