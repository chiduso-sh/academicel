import type { Feature, PricingPlan, Testimonial, TrendingTopic } from "@/types";

export const APP_NAME = "Academicel";
export const APP_TAGLINE = "AI-Powered Academic Research Platform";
export const APP_DESCRIPTION =
  "Discover, understand, and organize high-quality academic content with the power of AI. Search papers, articles, videos, and more — all in one place.";

export const SAMPLE_PROMPTS = [
  "Explain reinforcement learning from beginner to advanced",
  "Latest research papers on large language models",
  "How do transformers work in deep learning?",
  "Climate change impact on biodiversity — recent studies",
  "Best resources to learn quantum computing",
  "Research on CRISPR gene editing advances 2024",
  "How React Server Components work internally",
  "Papers on protein structure prediction and AlphaFold",
];

export const TRENDING_TOPICS: TrendingTopic[] = [
  {
    id: "1",
    title: "Large Language Models",
    description: "Frontier research on GPT, Claude, Gemini, and open-source LLMs",
    resultCount: 12400,
    trend: "up",
    trendPercentage: 340,
    tags: ["AI", "NLP", "Deep Learning"],
    icon: "🧠",
  },
  {
    id: "2",
    title: "Climate Change",
    description: "Latest papers on climate modeling, sea level rise, and mitigation",
    resultCount: 8900,
    trend: "up",
    trendPercentage: 28,
    tags: ["Environment", "Science", "Policy"],
    icon: "🌍",
  },
  {
    id: "3",
    title: "CRISPR Gene Editing",
    description: "Advances in gene therapy, base editing, and prime editing",
    resultCount: 5600,
    trend: "up",
    trendPercentage: 67,
    tags: ["Biology", "Medicine", "Genetics"],
    icon: "🧬",
  },
  {
    id: "4",
    title: "Quantum Computing",
    description: "Error correction, quantum supremacy, and practical applications",
    resultCount: 4200,
    trend: "up",
    trendPercentage: 89,
    tags: ["Physics", "Computer Science"],
    icon: "⚛️",
  },
  {
    id: "5",
    title: "Multimodal AI",
    description: "Vision-language models, audio AI, and cross-modal learning",
    resultCount: 7800,
    trend: "up",
    trendPercentage: 210,
    tags: ["AI", "Computer Vision", "NLP"],
    icon: "👁️",
  },
  {
    id: "6",
    title: "Neuromorphic Computing",
    description: "Brain-inspired chips, spiking neural networks, Intel Loihi",
    resultCount: 2100,
    trend: "stable",
    tags: ["Hardware", "AI", "Neuroscience"],
    icon: "💡",
  },
];

export const FEATURES: Feature[] = [
  {
    id: "ai-research",
    title: "AI Research Copilot",
    description:
      "Ask complex questions in natural language. Our AI understands context, synthesizes information across sources, and delivers expert-level research insights instantly.",
    icon: "🤖",
    gradient: "from-blue-500 to-violet-600",
  },
  {
    id: "multi-source",
    title: "Multi-Source Search",
    description:
      "Simultaneously searches arXiv, Semantic Scholar, CrossRef, PubMed, YouTube, and premium databases — giving you comprehensive coverage in milliseconds.",
    icon: "🔍",
    gradient: "from-violet-500 to-purple-600",
  },
  {
    id: "pdf-download",
    title: "PDF Library & Downloads",
    description:
      "Preview, annotate, highlight, and download academic papers directly. Build your personal research library with smart organization.",
    icon: "📄",
    gradient: "from-emerald-500 to-teal-600",
  },
  {
    id: "youtube-learning",
    title: "YouTube Learning Integration",
    description:
      "AI-powered analysis of educational videos. Get timestamped summaries, key insights, and curated playlists aligned with your research topics.",
    icon: "🎬",
    gradient: "from-red-500 to-rose-600",
  },
  {
    id: "citations",
    title: "Citation Generator",
    description:
      "Instantly generate citations in APA, MLA, Chicago, Harvard, and BibTeX. Export to Zotero, Mendeley, or your document with one click.",
    icon: "📝",
    gradient: "from-amber-500 to-orange-600",
  },
  {
    id: "workspace",
    title: "Research Workspace",
    description:
      "Organize research into collections, add notes, create timelines, and collaborate with teammates. Think Notion built specifically for academic research.",
    icon: "🗂️",
    gradient: "from-pink-500 to-rose-600",
  },
  {
    id: "ai-summaries",
    title: "Instant AI Summaries",
    description:
      "Complex papers explained simply. Our AI generates layered summaries — from 3-sentence overviews to comprehensive breakdowns with key findings.",
    icon: "⚡",
    gradient: "from-yellow-500 to-amber-600",
  },
  {
    id: "semantic-search",
    title: "Semantic Search Engine",
    description:
      "Vector-based semantic search understands meaning, not just keywords. Find conceptually related work even when terminology differs across fields.",
    icon: "🧠",
    gradient: "from-indigo-500 to-blue-600",
  },
];

export const PRICING_PLANS: PricingPlan[] = [
  {
    id: "free",
    name: "Explorer",
    price: 0,
    period: "month",
    description: "Perfect for students and casual researchers",
    features: [
      "50 AI-powered searches per month",
      "Basic paper summaries",
      "Save up to 100 resources",
      "3 research collections",
      "Citation generator (APA, MLA)",
      "YouTube video summaries",
      "Basic PDF viewer",
      "Community support",
    ],
  },
  {
    id: "pro",
    name: "Researcher",
    price: 19,
    period: "month",
    description: "For serious researchers and academics",
    highlighted: true,
    badge: "Most Popular",
    features: [
      "Unlimited AI-powered searches",
      "Advanced multi-document analysis",
      "Unlimited resource saves",
      "Unlimited collections",
      "All citation formats + BibTeX",
      "PDF annotations & highlights",
      "AI study mode (flashcards, quizzes)",
      "Knowledge graph visualization",
      "Priority API access",
      "Export to Notion, Zotero, Mendeley",
      "Priority support",
    ],
  },
  {
    id: "enterprise",
    name: "Institution",
    price: 99,
    period: "month",
    description: "For universities, labs, and research teams",
    features: [
      "Everything in Researcher",
      "Team workspaces (up to 25 users)",
      "Shared research libraries",
      "Admin dashboard & analytics",
      "Custom AI model fine-tuning",
      "SSO & SAML integration",
      "API access for integrations",
      "Dedicated account manager",
      "Custom data retention policies",
      "SLA guarantee",
      "24/7 dedicated support",
    ],
  },
];

export const TESTIMONIALS: Testimonial[] = [
  {
    id: "1",
    name: "Dr. Sarah Chen",
    role: "AI Research Scientist",
    organization: "MIT CSAIL",
    content:
      "Academicel has completely transformed how I approach literature reviews. What used to take days now takes hours. The semantic search is frighteningly accurate.",
    rating: 5,
  },
  {
    id: "2",
    name: "Marcus Williams",
    role: "PhD Candidate",
    organization: "Stanford University",
    content:
      "The AI summaries save me so much time. I can rapidly triage hundreds of papers and focus on the ones that actually matter for my research. Game changer.",
    rating: 5,
  },
  {
    id: "3",
    name: "Priya Sharma",
    role: "Machine Learning Engineer",
    organization: "Google DeepMind",
    content:
      "Finally a research tool that actually understands context. The multi-source search and citation tracking alone is worth every penny.",
    rating: 5,
  },
  {
    id: "4",
    name: "James O'Brien",
    role: "Professor of Computational Biology",
    organization: "Oxford University",
    content:
      "I recommend Academicel to all my graduate students. The knowledge graph and research workspace features are incredibly powerful for collaborative projects.",
    rating: 5,
  },
  {
    id: "5",
    name: "Yuki Tanaka",
    role: "Undergraduate Researcher",
    organization: "Caltech",
    content:
      "As someone just getting into research, Academicel made the process so much less overwhelming. The AI explains complex papers in plain language. Absolutely love it.",
    rating: 5,
  },
  {
    id: "6",
    name: "Dr. Amara Osei",
    role: "Climate Scientist",
    organization: "NOAA",
    content:
      "The multi-source coverage is unmatched. It pulls from arXiv, Semantic Scholar, and even relevant YouTube lectures — all in one cohesive interface.",
    rating: 5,
  },
];

export const NAV_LINKS = [
  { label: "Features", href: "#features" },
  { label: "Pricing", href: "#pricing" },
  { label: "Demo", href: "#demo" },
  { label: "Blog", href: "/blog" },
];
