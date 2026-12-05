"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import {
  BookOpen, Search, Plus, Folder, BookmarkCheck, Clock,
  TrendingUp, Sparkles, FileText, PlayCircle, Globe,
  MoreHorizontal, Trash2, Edit3, Share2, Star, Zap,
  LayoutDashboard, Library, Settings, LogOut, User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useSearchStore } from "@/store/useSearchStore";
import { formatDate, cn } from "@/lib/utils";
import { APP_NAME } from "@/lib/constants";
import type { SearchResult } from "@/types";

export default function DashboardPage() {
  const router = useRouter();
  const {
    collections,
    savedResources,
    recentSearches,
    createCollection,
    deleteCollection,
    activeCollection,
    setActiveCollection,
  } = useSearchStore();

  const [newCollectionName, setNewCollectionName] = useState("");
  const [showNewCollection, setShowNewCollection] = useState(false);
  const [activeTab, setActiveTab] = useState<"overview" | "saved" | "collections">("overview");

  const handleCreateCollection = () => {
    if (!newCollectionName.trim()) return;
    createCollection(newCollectionName.trim());
    setNewCollectionName("");
    setShowNewCollection(false);
  };

  const activeCollectionData = collections.find((c) => c.id === activeCollection);
  const displayResources = activeCollection
    ? savedResources.filter((r) => r.collectionId === activeCollection)
    : savedResources;

  const stats = [
    { label: "Saved Papers", value: savedResources.filter((r) => r.result.sourceType === "paper").length, icon: FileText, color: "text-blue-500" },
    { label: "Saved Videos", value: savedResources.filter((r) => r.result.sourceType === "video").length, icon: PlayCircle, color: "text-red-500" },
    { label: "Collections", value: collections.length, icon: Folder, color: "text-violet-500" },
    { label: "Searches", value: recentSearches.length, icon: Search, color: "text-emerald-500" },
  ];

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar */}
      <div className="w-64 shrink-0 border-r border-border/50 flex flex-col bg-card/50">
        {/* Logo */}
        <div className="p-4 border-b border-border/50">
          <button
            onClick={() => router.push("/")}
            className="flex items-center gap-2.5"
          >
            <div className="h-8 w-8 rounded-xl bg-brand-gradient flex items-center justify-center">
              <BookOpen className="h-4 w-4 text-white" />
            </div>
            <span className="font-bold text-gradient">{APP_NAME}</span>
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto scrollbar-thin">
          {/* Quick actions */}
          <button
            onClick={() => router.push("/search")}
            className="flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
          >
            <Search className="h-4 w-4" />
            New Search
            <kbd className="ml-auto text-[10px] px-1.5 py-0.5 rounded border border-border font-mono">⌘K</kbd>
          </button>

          <Separator className="my-2" />

          {/* Main nav */}
          {[
            { label: "Overview", icon: LayoutDashboard, tab: "overview" as const },
            { label: "Saved Resources", icon: BookmarkCheck, tab: "saved" as const },
            { label: "Collections", icon: Library, tab: "collections" as const },
          ].map(({ label, icon: Icon, tab }) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                "flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-sm transition-colors",
                activeTab === tab
                  ? "bg-primary/10 text-primary font-medium"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent"
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
              {tab === "saved" && savedResources.length > 0 && (
                <Badge variant="secondary" className="ml-auto text-[10px]">
                  {savedResources.length}
                </Badge>
              )}
            </button>
          ))}

          <Separator className="my-2" />

          {/* Collections list */}
          <div className="px-3 py-1.5 flex items-center justify-between">
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
              Collections
            </p>
            <button
              onClick={() => setShowNewCollection(!showNewCollection)}
              className="h-5 w-5 flex items-center justify-center rounded hover:bg-accent text-muted-foreground hover:text-foreground"
            >
              <Plus className="h-3 w-3" />
            </button>
          </div>

          {showNewCollection && (
            <div className="px-3 pb-2">
              <div className="flex gap-1.5">
                <Input
                  value={newCollectionName}
                  onChange={(e) => setNewCollectionName(e.target.value)}
                  placeholder="Collection name..."
                  className="h-7 text-xs"
                  onKeyDown={(e) => e.key === "Enter" && handleCreateCollection()}
                  autoFocus
                />
                <Button size="icon-sm" onClick={handleCreateCollection}>
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}

          {collections.length === 0 ? (
            <p className="px-3 text-xs text-muted-foreground py-2">
              No collections yet. Save a paper to create one.
            </p>
          ) : (
            collections.map((col) => (
              <button
                key={col.id}
                onClick={() => {
                  setActiveCollection(col.id);
                  setActiveTab("saved");
                }}
                className={cn(
                  "flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-sm transition-colors group",
                  activeCollection === col.id
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent"
                )}
              >
                <Folder className="h-4 w-4 shrink-0" />
                <span className="truncate flex-1 text-left">{col.name}</span>
                <span className="text-[10px] text-muted-foreground">
                  {col.items.length}
                </span>
              </button>
            ))
          )}
        </nav>

        {/* User area */}
        <div className="p-3 border-t border-border/50">
          <button className="flex items-center gap-2.5 w-full px-3 py-2 rounded-lg hover:bg-accent transition-colors">
            <Avatar className="h-7 w-7">
              <AvatarFallback className="bg-brand-gradient text-white text-xs">
                R
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0 text-left">
              <p className="text-sm font-medium truncate">Researcher</p>
              <p className="text-[10px] text-muted-foreground">Free plan</p>
            </div>
            <Settings className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
          </button>
        </div>
      </div>

      {/* Main content */}
      <ScrollArea className="flex-1">
        <div className="p-6 max-w-5xl">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-between mb-8"
          >
            <div>
              <h1 className="text-2xl font-bold">
                {activeTab === "overview" && "Research Dashboard"}
                {activeTab === "saved" && (
                  activeCollectionData ? activeCollectionData.name : "Saved Resources"
                )}
                {activeTab === "collections" && "My Collections"}
              </h1>
              <p className="text-sm text-muted-foreground mt-0.5">
                {activeTab === "overview" && "Your research hub — saved papers, collections, and insights"}
                {activeTab === "saved" && `${displayResources.length} saved resources`}
                {activeTab === "collections" && `${collections.length} collections`}
              </p>
            </div>
            <Button
              onClick={() => router.push("/search")}
              className="gap-2"
            >
              <Sparkles className="h-4 w-4" />
              New Research
            </Button>
          </motion.div>

          {/* Overview Tab */}
          {activeTab === "overview" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-8"
            >
              {/* Stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {stats.map(({ label, value, icon: Icon, color }, i) => (
                  <motion.div
                    key={label}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="rounded-xl border border-border/50 bg-card p-4"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <Icon className={cn("h-5 w-5", color)} />
                      <span className="text-2xl font-bold">{value}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">{label}</p>
                  </motion.div>
                ))}
              </div>

              {/* Recent searches */}
              {recentSearches.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    Recent Searches
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {recentSearches.map((s) => (
                      <button
                        key={s}
                        onClick={() => router.push(`/search?q=${encodeURIComponent(s)}`)}
                        className="px-3 py-1.5 rounded-full border border-border/60 bg-card text-sm text-muted-foreground hover:text-foreground hover:border-primary/30 transition-all"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Empty state */}
              {savedResources.length === 0 && recentSearches.length === 0 && (
                <div className="text-center py-20 rounded-2xl border border-dashed border-border">
                  <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-gradient shadow-glow-sm mb-4 animate-float">
                    <BookOpen className="h-8 w-8 text-white" />
                  </div>
                  <h3 className="text-xl font-bold mb-2">Start your research journey</h3>
                  <p className="text-muted-foreground mb-6 max-w-sm mx-auto text-sm">
                    Search for papers, articles, and videos. Save your favorites to build a personal research library.
                  </p>
                  <Button onClick={() => router.push("/search")} variant="gradient" className="gap-2">
                    <Sparkles className="h-4 w-4" />
                    Start Researching
                  </Button>
                </div>
              )}

              {/* Recent saved */}
              {savedResources.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    <Star className="h-4 w-4 text-amber-400" />
                    Recently Saved
                  </h3>
                  <div className="grid gap-3">
                    {savedResources.slice(0, 3).map((resource) => (
                      <SavedResourceCard key={resource.id} resource={resource} />
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* Saved Tab */}
          {activeTab === "saved" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-3"
            >
              {activeCollection && (
                <button
                  onClick={() => setActiveCollection(null)}
                  className="text-sm text-primary hover:underline mb-2 flex items-center gap-1"
                >
                  ← All saved resources
                </button>
              )}
              {displayResources.length === 0 ? (
                <div className="text-center py-16 text-muted-foreground">
                  <BookmarkCheck className="h-12 w-12 mx-auto mb-4 opacity-30" />
                  <p className="font-medium mb-1">No saved resources</p>
                  <p className="text-sm">Search for papers and save them here</p>
                  <Button className="mt-4" onClick={() => router.push("/search")}>
                    Start Searching
                  </Button>
                </div>
              ) : (
                displayResources.map((resource) => (
                  <SavedResourceCard key={resource.id} resource={resource} />
                ))
              )}
            </motion.div>
          )}

          {/* Collections Tab */}
          {activeTab === "collections" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-4"
            >
              {/* New collection */}
              <div className="rounded-xl border border-dashed border-border p-4 flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-muted flex items-center justify-center">
                  <Plus className="h-5 w-5 text-muted-foreground" />
                </div>
                <div className="flex-1">
                  <Input
                    value={newCollectionName}
                    onChange={(e) => setNewCollectionName(e.target.value)}
                    placeholder="Create a new collection..."
                    className="border-0 bg-transparent p-0 h-auto text-sm focus-visible:ring-0 placeholder:text-muted-foreground/60"
                    onKeyDown={(e) => e.key === "Enter" && handleCreateCollection()}
                  />
                </div>
                {newCollectionName && (
                  <Button size="sm" onClick={handleCreateCollection}>
                    Create
                  </Button>
                )}
              </div>

              {collections.length === 0 ? (
                <div className="text-center py-16 text-muted-foreground">
                  <Folder className="h-12 w-12 mx-auto mb-4 opacity-30" />
                  <p className="font-medium mb-1">No collections yet</p>
                  <p className="text-sm">Create your first collection above</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {collections.map((col, i) => (
                    <motion.div
                      key={col.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className="rounded-xl border border-border/50 bg-card p-5 hover:border-primary/20 hover:shadow-card transition-all group cursor-pointer"
                      onClick={() => {
                        setActiveCollection(col.id);
                        setActiveTab("saved");
                      }}
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary/20 to-violet-500/20 flex items-center justify-center">
                          <Folder className="h-5 w-5 text-primary" />
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteCollection(col.id);
                          }}
                          className="opacity-0 group-hover:opacity-100 h-7 w-7 flex items-center justify-center rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-all"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <h3 className="font-semibold mb-1 group-hover:text-primary transition-colors">
                        {col.name}
                      </h3>
                      {col.description && (
                        <p className="text-xs text-muted-foreground mb-2">{col.description}</p>
                      )}
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>{col.items.length} items</span>
                        <span>{formatDate(col.updatedAt)}</span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}

function SavedResourceCard({ resource }: { resource: { id: string; result: SearchResult; savedAt: Date } }) {
  const { result } = resource;
  const Icon = result.sourceType === "video" ? PlayCircle : result.sourceType === "paper" ? FileText : Globe;

  return (
    <div className="rounded-xl border border-border/50 bg-card p-4 hover:border-primary/20 hover:shadow-card transition-all group">
      <div className="flex items-start gap-3">
        <div className={cn(
          "h-8 w-8 rounded-lg flex items-center justify-center shrink-0",
          result.sourceType === "video" ? "bg-red-500/10" : result.sourceType === "paper" ? "bg-blue-500/10" : "bg-muted"
        )}>
          <Icon className={cn(
            "h-4 w-4",
            result.sourceType === "video" ? "text-red-500" : result.sourceType === "paper" ? "text-blue-500" : "text-muted-foreground"
          )} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm line-clamp-1 group-hover:text-primary transition-colors">
            {result.title}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {result.authors?.map((a) => a.name).join(", ")} · {result.source}
          </p>
          {result.summary && (
            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{result.summary}</p>
          )}
        </div>
        <a
          href={result.url}
          target="_blank"
          rel="noopener noreferrer"
          className="opacity-0 group-hover:opacity-100 h-7 w-7 flex items-center justify-center rounded-lg hover:bg-accent text-muted-foreground transition-all shrink-0"
        >
          <Globe className="h-3.5 w-3.5" />
        </a>
      </div>
      <div className="mt-2 ml-11 text-[10px] text-muted-foreground">
        Saved {formatDate(resource.savedAt)}
      </div>
    </div>
  );
}
