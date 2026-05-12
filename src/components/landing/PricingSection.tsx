"use client";

import React, { useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { useRouter } from "next/navigation";
import { Check, Zap, ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PRICING_PLANS } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function PricingSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  const router = useRouter();
  const [billing, setBilling] = useState<"month" | "year">("month");

  return (
    <section id="pricing" className="py-24 bg-muted/20 relative overflow-hidden">
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
      <div className="absolute inset-0 bg-dot opacity-20" />

      {/* Background orbs */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[600px] w-[600px] rounded-full bg-primary/5 blur-[120px] pointer-events-none" />

      <div ref={ref} className="mx-auto max-w-7xl px-4 sm:px-6 relative">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-sm mb-6">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <span className="text-muted-foreground">Simple, transparent pricing</span>
          </div>
          <h2 className="text-4xl sm:text-5xl font-bold tracking-tight mb-4">
            Start free, <span className="text-gradient">scale with research</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-8">
            No credit card required. Upgrade when you need more power.
          </p>

          {/* Billing toggle */}
          <div className="inline-flex items-center gap-3 rounded-xl border border-border p-1 bg-background/80">
            <button
              onClick={() => setBilling("month")}
              className={cn(
                "px-4 py-1.5 rounded-lg text-sm font-medium transition-all",
                billing === "month"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Monthly
            </button>
            <button
              onClick={() => setBilling("year")}
              className={cn(
                "px-4 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-2",
                billing === "year"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Yearly
              <Badge variant="success" className="text-[10px] py-0 px-1.5 h-4">
                Save 20%
              </Badge>
            </button>
          </div>
        </motion.div>

        {/* Pricing cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {PRICING_PLANS.map((plan, i) => {
            const price = billing === "year"
              ? plan.price === 0 ? 0 : Math.round(plan.price * 0.8)
              : plan.price;

            return (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 30 }}
                animate={isInView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className={cn(
                  "relative rounded-2xl border p-8 flex flex-col",
                  plan.highlighted
                    ? "border-primary/40 bg-card shadow-glow-sm"
                    : "border-border/50 bg-card hover:border-primary/20 hover:shadow-card-hover",
                  "transition-all duration-300"
                )}
              >
                {/* Popular badge */}
                {plan.badge && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                    <Badge variant="gradient" className="px-3 py-1 text-xs shadow-glow-sm">
                      <Zap className="h-3 w-3 mr-1" />
                      {plan.badge}
                    </Badge>
                  </div>
                )}

                {/* Highlight border glow */}
                {plan.highlighted && (
                  <div className="absolute inset-0 rounded-2xl bg-brand-gradient opacity-5 pointer-events-none" />
                )}

                {/* Plan name */}
                <div className="mb-6">
                  <h3 className="font-bold text-xl mb-1">{plan.name}</h3>
                  <p className="text-sm text-muted-foreground">{plan.description}</p>
                </div>

                {/* Price */}
                <div className="flex items-end gap-1 mb-6">
                  <span className="text-4xl font-bold">
                    {price === 0 ? "Free" : `$${price}`}
                  </span>
                  {price > 0 && (
                    <span className="text-muted-foreground mb-1.5">
                      /{billing === "year" ? "mo, billed annually" : "month"}
                    </span>
                  )}
                </div>

                {/* CTA */}
                <Button
                  variant={plan.highlighted ? "gradient" : "outline"}
                  className="w-full mb-8 gap-2"
                  onClick={() => router.push(plan.id === "free" ? "/search" : "/signup")}
                >
                  {plan.id === "free" ? "Get Started Free" : `Get ${plan.name}`}
                  <ArrowRight className="h-4 w-4" />
                </Button>

                {/* Features */}
                <div className="space-y-3 flex-1">
                  {plan.features.map((feature) => (
                    <div key={feature} className="flex items-start gap-3">
                      <div className="mt-0.5 h-4 w-4 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                        <Check className="h-2.5 w-2.5 text-primary" />
                      </div>
                      <span className="text-sm text-muted-foreground">{feature}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* FAQ teaser */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={isInView ? { opacity: 1 } : {}}
          transition={{ delay: 0.8 }}
          className="text-center mt-10 text-sm text-muted-foreground"
        >
          Questions?{" "}
          <button className="text-primary hover:underline">View our FAQ</button> or{" "}
          <button className="text-primary hover:underline">talk to us</button>
        </motion.div>
      </div>
    </section>
  );
}
