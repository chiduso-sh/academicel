import { NextResponse } from "next/server";
import { performSearch } from "@/lib/api/search";
import { generateAISummary } from "@/lib/api/ai";
import { parseSearchParams } from "@/server/search/schema";
import { badRequest, withRequest } from "@/server/shared/request";

export const runtime = "nodejs";
export const maxDuration = 30;

export const GET = withRequest("/api/search", async (request, { log, annotate }) => {
  const parsed = parseSearchParams(new URL(request.url).searchParams);
  if (!parsed.ok) return badRequest(parsed.error);
  const query = parsed.value.q;

  try {
    const startTime = Date.now();
    const searchData = await performSearch(query);
    const results = searchData.results || [];

    annotate({ results: results.length });

    let aiSummary = "";
    if (results.length > 0) {
      aiSummary = await generateAISummary(query, results);
    }

    return NextResponse.json({
      ...searchData,
      aiSummary,
      processingTimeMs: Date.now() - startTime,
    });
  } catch (error) {
    log.error("search_failed", { error: error instanceof Error ? error : String(error) });
    return NextResponse.json(
      { error: "Search failed. Please try again." },
      { status: 500 }
    );
  }
});
