# Academicel — AI-Powered Academic Research Platform

> Discover, understand, and organize high-quality academic content with the power of AI.

Academicel is a world-class AI-powered academic research platform that helps students, researchers, engineers, and developers instantly find, understand, organize, and download high-quality academic content from across the internet.

---

## ✨ Features

- **AI Research Copilot** — Ask complex research questions in natural language
- **Multi-Source Search** — arXiv, Semantic Scholar, CrossRef, YouTube, and more
- **AI Summaries** — Instant AI-generated summaries with streaming responses
- **PDF Library** — Preview, download, and annotate research papers
- **YouTube Learning** — AI-powered video analysis with key timestamps
- **Citation Generator** — APA, MLA, Chicago, Harvard, BibTeX formats
- **Research Workspace** — Collections, notes, and organized research library
- **AI Chat Assistant** — Conversational research copilot
- **Dark / Light Mode** — Premium UI in both themes
- **Command Palette** — Cmd/Ctrl+K quick navigation

---

## 🚀 Quick Start

```bash
git clone https://github.com/yourname/academicel.git
cd academicel
npm install
cp .env.example .env.local
# Fill in your API keys
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## 🔑 Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `ANTHROPIC_API_KEY` | Recommended | Claude AI for summaries & chat |
| `YOUTUBE_API_KEY` | Optional | YouTube video results |
| `SEMANTIC_SCHOLAR_API_KEY` | Optional | Higher SS API rate limits |
| `TAVILY_API_KEY` | Optional | Enhanced web search |

**Without API keys:** Works with rich demo data for development.

---

## 🏗️ Architecture

```
src/
├── app/
│   ├── page.tsx              # Landing page
│   ├── search/page.tsx       # Search experience  
│   ├── dashboard/page.tsx    # Research workspace
│   └── api/
│       ├── search/route.ts   # Multi-source search
│       └── ai/chat/route.ts  # Streaming AI chat
├── components/
│   ├── ai/                   # AI chat UI
│   ├── landing/              # Landing sections
│   ├── layout/               # Navbar, Footer
│   ├── search/               # Search components
│   └── ui/                   # Core primitives
├── lib/
│   ├── api/search.ts         # arXiv + SS + YouTube
│   ├── api/ai.ts             # Claude AI integration
│   └── constants.ts          # App config
└── store/useSearchStore.ts   # Zustand state
```

---

## 🚢 Deployment

```bash
# Vercel (recommended)
npm install -g vercel && vercel

# Production build
npm run build && npm start
```

---

## 📄 License

MIT — Built with ❤️ for the research community.
