import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(date));
}

export function formatNumber(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return num.toString();
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str;
  return str.slice(0, length) + "...";
}

export function slugify(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function estimateReadingTime(text: string): number {
  const wordsPerMinute = 200;
  const words = text.trim().split(/\s+/).length;
  return Math.ceil(words / wordsPerMinute);
}

export function extractDomain(url: string): string {
  try {
    return new URL(url).hostname.replace("www.", "");
  } catch {
    return url;
  }
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function generateId(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}

export const sourceTypeColors: Record<string, string> = {
  paper: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
  article: "bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20",
  video: "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20",
  blog: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  docs: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20",
  lecture: "bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/20",
};

export const sourceTypeIcons: Record<string, string> = {
  paper: "📄",
  article: "📰",
  video: "🎬",
  blog: "✍️",
  docs: "📚",
  lecture: "🎓",
};
