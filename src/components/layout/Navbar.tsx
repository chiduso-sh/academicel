"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  BookOpen,
  Sparkles,
  Menu,
  X,
  Command,
  Moon,
  Sun,
  GitBranch,
  ChevronRight,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useSearchStore } from "@/store/useSearchStore";
import { cn } from "@/lib/utils";
import { APP_NAME, NAV_LINKS } from "@/lib/constants";

export function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { theme, setTheme, setCommandPaletteOpen } = useSearchStore();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const isSearchPage = pathname?.startsWith("/search");
  const isDashboard = pathname?.startsWith("/dashboard");

  const handleSearch = () => {
    router.push("/search");
  };

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.classList.toggle("dark", next === "dark");
  };

  return (
    <>
      <motion.header
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className={cn(
          "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
          scrolled || isSearchPage || isDashboard
            ? "border-b border-border/50 bg-background/80 backdrop-blur-xl shadow-sm"
            : "bg-transparent"
        )}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="relative h-8 w-8 rounded-xl bg-brand-gradient flex items-center justify-center shadow-glow-sm group-hover:shadow-glow-md transition-shadow duration-300">
              <BookOpen className="h-4 w-4 text-white" />
              <div className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 border-2 border-background" />
            </div>
            <span className="font-bold text-lg tracking-tight">
              <span className="text-gradient">{APP_NAME}</span>
            </span>
            <Badge variant="gradient" className="text-[10px] py-0 px-1.5 h-4">
              Beta
            </Badge>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="px-3 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors rounded-lg hover:bg-accent"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            {/* Search trigger */}
            {!isSearchPage && (
              <button
                onClick={handleSearch}
                className="hidden sm:flex items-center gap-2 h-8 px-3 rounded-lg border border-border bg-muted/50 text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-all duration-200 hover:border-primary/30"
              >
                <Search className="h-3.5 w-3.5" />
                <span>Search papers...</span>
                <kbd className="ml-2 hidden lg:inline-flex h-5 items-center gap-1 rounded border border-border bg-background px-1.5 font-mono text-[10px]">
                  <Command className="h-2.5 w-2.5" />K
                </kbd>
              </button>
            )}

            {/* Command palette */}
            <button
              onClick={() => setCommandPaletteOpen(true)}
              className="h-8 w-8 flex items-center justify-center rounded-lg hover:bg-accent transition-colors sm:hidden"
              aria-label="Open command palette"
            >
              <Search className="h-4 w-4 text-muted-foreground" />
            </button>

            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              className="h-8 w-8 flex items-center justify-center rounded-lg hover:bg-accent transition-colors"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-muted-foreground" />
              ) : (
                <Moon className="h-4 w-4 text-muted-foreground" />
              )}
            </button>

            <Link
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:flex h-8 w-8 items-center justify-center rounded-lg hover:bg-accent transition-colors"
            >
              <GitBranch className="h-4 w-4 text-muted-foreground" />
            </Link>

            <Button
              variant="outline"
              size="sm"
              className="hidden sm:flex"
              onClick={() => router.push("/dashboard")}
            >
              Sign in
            </Button>
            <Button
              size="sm"
              className="hidden sm:flex gap-1.5"
              onClick={() => router.push("/search")}
            >
              <Zap className="h-3.5 w-3.5" />
              Start Researching
            </Button>

            {/* Mobile menu */}
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="h-8 w-8 flex items-center justify-center rounded-lg hover:bg-accent transition-colors md:hidden"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="border-t border-border/50 bg-background/95 backdrop-blur-xl md:hidden overflow-hidden"
            >
              <div className="px-4 py-4 space-y-1">
                {NAV_LINKS.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-between px-3 py-2.5 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                  >
                    {link.label}
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                ))}
                <div className="pt-2 flex flex-col gap-2">
                  <Button variant="outline" onClick={() => { router.push("/dashboard"); setMobileOpen(false); }}>
                    Sign in
                  </Button>
                  <Button onClick={() => { router.push("/search"); setMobileOpen(false); }}>
                    <Sparkles className="h-4 w-4 mr-1" />
                    Start Researching
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.header>
    </>
  );
}
