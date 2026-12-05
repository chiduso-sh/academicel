import { runSearchStream } from "@/server/search/run";
import { parseSearchParams } from "@/server/search/schema";
import { badRequest, withRequest } from "@/server/shared/request";
import { NDJSON_CONTENT_TYPE } from "@/types/search";

export const runtime = "nodejs";
export const maxDuration = 30;

/**
 * `GET /api/search?q=` → one NDJSON stream of `SearchEvent`s (ADR-0003).
 * Invalid input is a plain JSON 400 before any streaming starts.
 */
export const GET = withRequest("/api/search", async (request, { log }) => {
  const parsed = parseSearchParams(new URL(request.url).searchParams);
  if (!parsed.ok) return badRequest(parsed.error);

  const stream = runSearchStream(parsed.value.q, { log, signal: request.signal });
  return new Response(stream, {
    headers: {
      "Content-Type": `${NDJSON_CONTENT_TYPE}; charset=utf-8`,
      "Cache-Control": "no-store",
      // Ask proxies not to buffer, so each line reaches the browser as it's written.
      "X-Accel-Buffering": "no",
    },
  });
});
