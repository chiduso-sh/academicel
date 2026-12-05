"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { SearchResult, SearchFilters, AIMessage, Collection, SavedResource } from "@/types";
import type { SearchEvent } from "@/types/search";
import { emptySearch, reduceSearchEvent, startSearchState, type SearchSlice } from "./search-events";

interface SearchState extends SearchSlice {
  // Search: the streamed fields come from SearchSlice (search-events.ts).
  /** Filled by model-generated follow-ups in Phase 1; empty until then. */
  followUpQuestions: string[];
  relatedTopics: string[];
  filters: SearchFilters;
  recentSearches: string[];

  // AI Chat
  messages: AIMessage[];
  chatOpen: boolean;

  // Workspace
  collections: Collection[];
  savedResources: SavedResource[];
  activeCollection: string | null;

  // UI
  sidebarOpen: boolean;
  commandPaletteOpen: boolean;
  theme: "light" | "dark" | "system";

  // Actions
  setQuery: (query: string) => void;
  /** Clear the previous search and start loading `query`. */
  startSearch: (query: string) => void;
  /** Fold one stream event into the search state. */
  applySearchEvent: (event: SearchEvent) => void;
  /** A request-level failure (bad input, network), outside the stream. */
  setSearchError: (message: string) => void;
  setFilters: (filters: Partial<SearchFilters>) => void;
  addRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;

  addMessage: (message: AIMessage) => void;
  updateLastMessage: (content: string) => void;
  clearMessages: () => void;
  setChatOpen: (open: boolean) => void;

  createCollection: (name: string, description?: string) => void;
  deleteCollection: (id: string) => void;
  saveResource: (collectionId: string, result: SearchResult) => void;
  unsaveResource: (id: string) => void;
  setActiveCollection: (id: string | null) => void;

  setSidebarOpen: (open: boolean) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setTheme: (theme: "light" | "dark" | "system") => void;

  resetSearch: () => void;
}

export const useSearchStore = create<SearchState>()(
  persist(
    (set, get) => ({
      ...emptySearch,
      followUpQuestions: [],
      relatedTopics: [],
      filters: {},
      recentSearches: [],
      messages: [],
      chatOpen: false,
      collections: [],
      savedResources: [],
      activeCollection: null,
      sidebarOpen: true,
      commandPaletteOpen: false,
      theme: "system",

      setQuery: (query) => set({ query }),
      startSearch: (query) => set({ ...startSearchState(query), followUpQuestions: [], relatedTopics: [] }),
      applySearchEvent: (event) => set((state) => reduceSearchEvent(state, event)),
      setSearchError: (error) => set({ isLoading: false, isStreaming: false, error }),
      setFilters: (filters) =>
        set((state) => ({ filters: { ...state.filters, ...filters } })),
      addRecentSearch: (query) =>
        set((state) => ({
          recentSearches: [
            query,
            ...state.recentSearches.filter((s) => s !== query),
          ].slice(0, 10),
        })),
      clearRecentSearches: () => set({ recentSearches: [] }),

      addMessage: (message) =>
        set((state) => ({ messages: [...state.messages, message] })),
      updateLastMessage: (content) =>
        set((state) => {
          const msgs = [...state.messages];
          if (msgs.length > 0) {
            msgs[msgs.length - 1] = { ...msgs[msgs.length - 1], content };
          }
          return { messages: msgs };
        }),
      clearMessages: () => set({ messages: [] }),
      setChatOpen: (chatOpen) => set({ chatOpen }),

      createCollection: (name, description) => {
        const collection: Collection = {
          id: Math.random().toString(36).substring(2),
          name,
          description,
          items: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        set((state) => ({ collections: [...state.collections, collection] }));
      },
      deleteCollection: (id) =>
        set((state) => ({
          collections: state.collections.filter((c) => c.id !== id),
          savedResources: state.savedResources.filter((r) => r.collectionId !== id),
        })),
      saveResource: (collectionId, result) => {
        const resource: SavedResource = {
          id: Math.random().toString(36).substring(2),
          collectionId,
          result,
          savedAt: new Date(),
        };
        set((state) => ({
          savedResources: [...state.savedResources, resource],
          collections: state.collections.map((c) =>
            c.id === collectionId
              ? { ...c, items: [...c.items, resource], updatedAt: new Date() }
              : c
          ),
        }));
      },
      unsaveResource: (id) =>
        set((state) => ({
          savedResources: state.savedResources.filter((r) => r.id !== id),
        })),
      setActiveCollection: (activeCollection) => set({ activeCollection }),

      setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
      setCommandPaletteOpen: (commandPaletteOpen) => set({ commandPaletteOpen }),
      setTheme: (theme) => set({ theme }),

      resetSearch: () => set((state) => ({ ...emptySearch, query: state.query, followUpQuestions: [], relatedTopics: [] })),
    }),
    {
      name: "academicel-store",
      partialize: (state) => ({
        recentSearches: state.recentSearches,
        collections: state.collections,
        savedResources: state.savedResources,
        theme: state.theme,
        sidebarOpen: state.sidebarOpen,
      }),
    }
  )
);
