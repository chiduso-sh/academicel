import { NextRequest, NextResponse } from "next/server";
import { performSearch } from "@/lib/api/search";
import { generateAISummary } from "@/lib/api/ai";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const query = searchParams.get("q");

  if (!query || query.trim().length === 0) {
    return NextResponse.json({ error: "Query parameter is required" }, { status: 400 });
  }

  try {
    const startTime = Date.now();
    const searchData = await performSearch(query);
    const results = searchData.results || [];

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
    console.error("Search error:", error);
    return NextResponse.json(
      { error: "Search failed. Please try again." },
      { status: 500 }
    );
  }
}
