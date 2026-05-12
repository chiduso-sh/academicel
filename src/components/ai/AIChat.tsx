"use client";

import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X, Send, Sparkles, Bot, User, Copy, Check,
  RefreshCw, Minimize2, Maximize2, MessageSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useSearchStore } from "@/store/useSearchStore";
import type { AIMessage } from "@/types";
import { cn, generateId } from "@/lib/utils";

const SUGGESTED_QUESTIONS = [
  "Summarize the top results for me",
  "What are the key findings across these papers?",
  "Generate a literature review outline",
  "Create flashcards from this research",
  "What are the research gaps in this field?",
];

export function AIChat() {
  const { messages, addMessage, updateLastMessage, clearMessages, chatOpen, setChatOpen } =
    useSearchStore();
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const sendMessage = async (content: string) => {
    if (!content.trim() || isLoading) return;
    setInput("");

    const userMsg: AIMessage = {
      id: generateId(),
      role: "user",
      content,
      timestamp: new Date(),
    };

    const assistantMsg: AIMessage = {
      id: generateId(),
      role: "assistant",
      content: "",
      timestamp: new Date(),
      isStreaming: true,
    };

    addMessage(userMsg);
    addMessage(assistantMsg);
    setIsLoading(true);

    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: content, history: messages }),
      });

      if (!response.ok) throw new Error("API error");

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";

      while (reader) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value);
        const lines = chunk.split("\n");
        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const data = line.slice(6);
            if (data === "[DONE]") break;
            try {
              const parsed = JSON.parse(data);
              accumulated += parsed.text || "";
              updateLastMessage(accumulated);
            } catch {}
          }
        }
      }
    } catch (error) {
      updateLastMessage(
        "I apologize, I encountered an error. Please check your API configuration and try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const copyMessage = async (id: string, content: string) => {
    await navigator.clipboard.writeText(content);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const renderContent = (content: string) => {
    return content.split("\n").map((line, i) => {
      if (line.startsWith("**") && line.endsWith("**")) {
        return <p key={i} className="font-semibold text-foreground mt-2 mb-0.5 text-sm">{line.slice(2, -2)}</p>;
      }
      if (line.match(/^\*\*.*\*\*/)) {
        const parts = line.split(/\*\*(.*?)\*\*/g);
        return (
          <p key={i} className="text-sm leading-relaxed">
            {parts.map((p, j) =>
              j % 2 === 1 ? <strong key={j}>{p}</strong> : p
            )}
          </p>
        );
      }
      if (line.startsWith("- ") || line.match(/^\d+\./)) {
        return <li key={i} className="text-sm leading-relaxed ml-3">{line.replace(/^[-\d.]\s*/, "")}</li>;
      }
      if (line.trim() === "") return <br key={i} />;
      return <p key={i} className="text-sm leading-relaxed">{line}</p>;
    });
  };

  if (!chatOpen) {
    return (
      <button
        onClick={() => setChatOpen(true)}
        className="fixed bottom-6 right-6 z-50 h-14 w-14 rounded-2xl bg-brand-gradient shadow-glow-md flex items-center justify-center hover:shadow-glow-lg transition-shadow duration-300 animate-bounce-slow"
      >
        <MessageSquare className="h-6 w-6 text-white" />
        {messages.length > 0 && (
          <div className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-red-500 border-2 border-background flex items-center justify-center">
            <span className="text-[10px] font-bold text-white">{messages.length}</span>
          </div>
        )}
      </button>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: 20 }}
      className="fixed bottom-6 right-6 z-50 flex flex-col rounded-2xl border border-border/50 bg-background shadow-glow-sm overflow-hidden"
      style={{ width: "380px", height: minimized ? "56px" : "520px" }}
    >
      {/* Header */}
      <div className="flex items-center gap-2 p-3 border-b border-border/50 bg-muted/20 shrink-0">
        <div className="h-7 w-7 rounded-lg bg-brand-gradient flex items-center justify-center">
          <Sparkles className="h-3.5 w-3.5 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold">AI Research Assistant</p>
          <p className="text-[10px] text-muted-foreground">
            {isLoading ? "Thinking..." : "Ready to help"}
          </p>
        </div>
        <div className="flex items-center gap-0.5">
          <button
            onClick={clearMessages}
            className="h-7 w-7 flex items-center justify-center rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
            title="Clear chat"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => setMinimized(!minimized)}
            className="h-7 w-7 flex items-center justify-center rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
          >
            {minimized ? <Maximize2 className="h-3.5 w-3.5" /> : <Minimize2 className="h-3.5 w-3.5" />}
          </button>
          <button
            onClick={() => setChatOpen(false)}
            className="h-7 w-7 flex items-center justify-center rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {!minimized && (
        <>
          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-3 scrollbar-thin">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full gap-4 py-8">
                <div className="h-12 w-12 rounded-2xl bg-brand-gradient flex items-center justify-center shadow-glow-sm">
                  <Bot className="h-6 w-6 text-white" />
                </div>
                <div className="text-center">
                  <p className="font-semibold text-sm mb-1">AI Research Copilot</p>
                  <p className="text-xs text-muted-foreground max-w-[200px]">
                    Ask me anything about your research. I can summarize papers, compare findings, and more.
                  </p>
                </div>
                <div className="w-full space-y-1.5">
                  {SUGGESTED_QUESTIONS.slice(0, 3).map((q) => (
                    <button
                      key={q}
                      onClick={() => sendMessage(q)}
                      className="w-full text-left text-xs px-3 py-2 rounded-lg border border-border/50 hover:border-primary/20 hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    "flex gap-2",
                    msg.role === "user" ? "justify-end" : "justify-start"
                  )}
                >
                  {msg.role === "assistant" && (
                    <div className="h-6 w-6 rounded-lg bg-brand-gradient flex items-center justify-center shrink-0 mt-0.5">
                      <Sparkles className="h-3 w-3 text-white" />
                    </div>
                  )}
                  <div
                    className={cn(
                      "max-w-[80%] rounded-xl px-3 py-2 relative group",
                      msg.role === "user"
                        ? "bg-primary text-primary-foreground rounded-br-sm"
                        : "bg-muted rounded-bl-sm"
                    )}
                  >
                    {msg.role === "assistant" ? (
                      <div className="prose prose-sm max-w-none">
                        {renderContent(msg.content)}
                        {msg.isStreaming && !msg.content && (
                          <div className="flex gap-1 py-1">
                            {[0, 1, 2].map((i) => (
                              <div
                                key={i}
                                className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-bounce"
                                style={{ animationDelay: `${i * 0.15}s` }}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-sm">{msg.content}</p>
                    )}

                    {/* Copy button */}
                    {msg.role === "assistant" && msg.content && (
                      <button
                        onClick={() => copyMessage(msg.id, msg.content)}
                        className="absolute -right-7 top-1 h-5 w-5 flex items-center justify-center rounded opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        {copiedId === msg.id ? (
                          <Check className="h-3 w-3 text-emerald-500" />
                        ) : (
                          <Copy className="h-3 w-3 text-muted-foreground" />
                        )}
                      </button>
                    )}
                  </div>
                  {msg.role === "user" && (
                    <div className="h-6 w-6 rounded-lg bg-secondary flex items-center justify-center shrink-0 mt-0.5">
                      <User className="h-3 w-3 text-muted-foreground" />
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Input */}
          <div className="p-3 border-t border-border/50 shrink-0">
            <div className="flex items-end gap-2 rounded-xl border border-border focus-within:border-primary/40 bg-muted/30 px-3 py-2 transition-colors">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask a research question..."
                className="flex-1 resize-none bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none max-h-24 scrollbar-hide"
                rows={1}
                style={{ minHeight: "20px" }}
              />
              <button
                onClick={() => sendMessage(input)}
                disabled={!input.trim() || isLoading}
                className="h-7 w-7 flex items-center justify-center rounded-lg bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity shrink-0"
              >
                {isLoading ? (
                  <div className="h-3.5 w-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
            <p className="text-[10px] text-muted-foreground mt-1.5 text-center">
              Press Enter to send · Shift+Enter for new line
            </p>
          </div>
        </>
      )}
    </motion.div>
  );
}
