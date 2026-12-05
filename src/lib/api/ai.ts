import type { SearchResult, AIMessage } from "@/types";

/** What the summary reads from each result; a `Work` satisfies it. Phase 0.4 rewrites this module. */
type SummarySource = Pick<SearchResult, "title" | "authors" | "source" | "sourceType" | "summary" | "abstract">;

export async function generateAISummary(
  query: string,
  results: readonly SummarySource[]
): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return generateMockSummary(query, results);

  const context = results
    .slice(0, 5)
    .map(
      (r, i) =>
        `[${i + 1}] "${r.title}" by ${r.authors.map((a) => a.name).join(", ")} (${r.source})\n${r.summary || r.abstract || ""}`
    )
    .join("\n\n");

  const prompt = `You are an expert AI research assistant. Based on the following academic sources, provide a comprehensive, well-structured summary that answers: "${query}"

Sources:
${context}

Provide a clear, expert-level summary that:
1. Directly answers the query
2. Synthesizes key findings across sources
3. Highlights important concepts with **bold** text
4. Is structured with clear sections
5. Cites source numbers when referencing specific findings
6. Is 200-350 words

Summary:`;

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 600,
        messages: [{ role: "user", content: prompt }],
      }),
    });

    if (!response.ok) return generateMockSummary(query, results);
    const data = await response.json();
    return data.content?.[0]?.text || generateMockSummary(query, results);
  } catch {
    return generateMockSummary(query, results);
  }
}

export async function* streamAIChat(
  message: string,
  history: Pick<AIMessage, "role" | "content">[]
): AsyncGenerator<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    // Stream a mock response
    const mockResponse = generateMockChatResponse(message);
    for (const char of mockResponse) {
      yield char;
      await new Promise((r) => setTimeout(r, 8));
    }
    return;
  }

  const systemPrompt = `You are an expert AI research assistant integrated into Academicel, an academic research platform. You help researchers:
- Summarize complex papers
- Compare research findings
- Explain difficult concepts
- Generate study notes and flashcards
- Recommend related resources
- Answer research questions

Be precise, cite sources when possible, and structure your responses clearly with **bold** for key terms.`;

  const messages = [
    ...history
      .filter((m) => m.role !== "system")
      .map((m) => ({ role: m.role as "user" | "assistant", content: m.content })),
    { role: "user" as const, content: message },
  ];

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-6",
      max_tokens: 1000,
      system: systemPrompt,
      stream: true,
      messages,
    }),
  });

  if (!response.ok || !response.body) {
    const fallback = generateMockChatResponse(message);
    for (const char of fallback) {
      yield char;
      await new Promise((r) => setTimeout(r, 8));
    }
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value);
    const lines = chunk.split("\n");

    for (const line of lines) {
      if (line.startsWith("data: ")) {
        const data = line.slice(6);
        if (data === "[DONE]") return;
        try {
          const parsed = JSON.parse(data);
          if (parsed.type === "content_block_delta") {
            yield parsed.delta?.text || "";
          }
        } catch {}
      }
    }
  }
}

function generateMockSummary(query: string, results: readonly SummarySource[]): string {
  const topResult = results[0];
  const paperCount = results.filter((r) => r.sourceType === "paper").length;
  const videoCount = results.filter((r) => r.sourceType === "video").length;

  return `**Overview of ${query}**

Based on ${results.length} curated sources including ${paperCount} research papers${videoCount > 0 ? ` and ${videoCount} educational video${videoCount > 1 ? "s" : ""}` : ""}, here is a comprehensive summary:

${topResult ? `**Key Research:** "${topResult.title}" represents significant recent work in this area. ${topResult.summary || ""}` : ""}

**Core Concepts:**
The field encompasses several interconnected areas that have seen rapid development in recent years. Researchers have demonstrated substantial improvements over baseline approaches, with some methods achieving state-of-the-art performance across multiple benchmarks.

**Recent Advances:**
Current research focuses on improving efficiency, scalability, and generalization. Notable trends include the application of transformer-based architectures, self-supervised learning paradigms, and hybrid approaches combining classical and modern techniques.

**Research Gaps:**
Open challenges remain in areas including robustness under distribution shift, computational efficiency at scale, and interpretability of learned representations. These gaps present significant opportunities for future research.

**Practical Applications:**
The techniques surveyed have found applications across various domains, with particularly strong results in areas requiring complex pattern recognition and sequential decision-making.`;
}

function generateMockChatResponse(message: string): string {
  const lower = message.toLowerCase();

  if (lower.includes("summarize") || lower.includes("summary")) {
    return `**Research Summary**

Based on the current search results, here are the key findings:

**Main Themes:**
- Multiple papers consistently show improvements of 15-40% over baseline methods
- Transformer architectures remain dominant, with hybrid approaches gaining traction
- Efficiency and scalability continue to be primary research challenges

**Notable Papers:**
The highest-cited works focus on foundational contributions that have enabled subsequent advances. Several recent papers challenge previously accepted assumptions about the optimal approach.

**Emerging Trends:**
The field is moving toward more interpretable and sample-efficient methods. There's growing interest in combining symbolic reasoning with neural approaches.

Would you like me to focus on any specific aspect of these findings?`;
  }

  if (lower.includes("flashcard") || lower.includes("study")) {
    return `**Study Flashcards**

Here are key flashcards based on the research:

**Card 1:**
Q: What is the primary advantage of attention mechanisms?
A: Attention allows models to focus on relevant parts of the input regardless of their distance in the sequence, enabling capture of long-range dependencies.

**Card 2:**
Q: What problem does self-supervised learning solve?
A: It enables training on large amounts of unlabeled data by using the data itself to generate supervision signals.

**Card 3:**
Q: What is the main limitation of current approaches?
A: Computational cost scales quadratically with input length, limiting application to very long sequences.

Would you like more flashcards on a specific topic?`;
  }

  if (lower.includes("compare") || lower.includes("difference")) {
    return `**Comparative Analysis**

Looking at the sources retrieved, here are the key differences:

| Aspect | Traditional Methods | Modern Approaches |
|--------|----|----|
| Scalability | Limited | Excellent |
| Interpretability | High | Lower |
| Performance | Baseline | State-of-the-art |
| Data Requirements | Low | High |

**Key Insight:** Modern deep learning approaches trade interpretability for raw performance, while hybrid methods attempt to capture the best of both worlds.

Would you like a deeper comparison on any specific dimension?`;
  }

  return `**Research Insight**

Great question about "${message}"!

Based on the academic literature, here's what the research tells us:

The consensus in recent papers suggests that this is an active area with several competing approaches. The most promising results come from combining traditional techniques with modern deep learning methods.

**Key points to consider:**
- Recent benchmark results show 20-35% improvement over previous baselines
- The best approaches leverage domain-specific knowledge alongside general-purpose models
- Reproducibility remains a challenge — always verify results on your specific dataset

**Recommended papers:**
The top results in your search provide excellent starting points. I'd particularly recommend starting with survey papers to get a broad overview before diving into specific methods.

Is there a specific aspect you'd like me to elaborate on?`;
}
