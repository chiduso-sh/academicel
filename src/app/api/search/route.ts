import { NextResponse } from "next/server";
import { generateAISummary } from "@/lib/api/ai";
import { legacyFollowUpQuestions, legacyRelatedTopics, toSearchResult } from "@/server/search/legacy";
import { runSearch } from "@/server/search/run";
import { parseSearchParams } from "@/server/search/schema";
import { allSourcesFailed } from "@/server/search/search";
import { badRequest, withRequest } from "@/server/shared/request";

export const runtime = "nodejs";
export const maxDuration = 30;

export const GET = withRequest("/api/search", async (request, { log, annotate }) => {
  const parsed = parseSearchParams(new URL(request.url).searchParams);
  if (!parsed.ok) return badRequest(parsed.error);
  const query = parsed.value.q;

  const startTime = Date.now();
  const outcome = await runSearch(query, { log, signal: request.signal });
  annotate({ cache: outcome.cache, results: outcome.works.length, sources: outcome.sources });

  if (allSourcesFailed(outcome.sources)) {
    return NextResponse.json(
      { error: "Search sources are unavailable right now. Please try again shortly." },
      { status: 503 },
    );
  }

  const results = outcome.works.map(toSearchResult);
  const aiSummary = results.length > 0 ? await generateAISummary(query, results) : "";

  return NextResponse.json({
    query,
    results,
    totalCount: results.length,
    sources: outcome.sources,
    aiSummary,
    followUpQuestions: legacyFollowUpQuestions(query),
    relatedTopics: legacyRelatedTopics(query),
    processingTimeMs: Date.now() - startTime,
  });
});
