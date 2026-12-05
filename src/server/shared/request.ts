import "server-only";
import { logger as rootLogger, type LogFields, type Logger } from "./logger";

/**
 * Wraps a route handler so every request gets:
 * - a request id (Vercel's `x-vercel-id` when present, otherwise a new UUID),
 *   echoed in the `x-request-id` response header;
 * - a logger whose lines carry that id;
 * - exactly one summary log line ("request") with route, method, status and
 *   duration, plus anything the handler added with `annotate()` (D26).
 *
 * For a streamed response, `ms` is the time to the first byte, not the end
 * of the stream.
 */

export interface RequestScope {
  requestId: string;
  log: Logger;
  /** Add fields to this request's summary line, e.g. cache hits or per-source latency. */
  annotate(fields: LogFields): void;
}

type Handler<Ctx> = (request: Request, scope: RequestScope, ctx: Ctx) => Promise<Response>;

export function requestIdFrom(request: Request): string {
  const fromPlatform = request.headers.get("x-vercel-id");
  return fromPlatform && fromPlatform.length <= 200 ? fromPlatform : crypto.randomUUID();
}

export function withRequest<Ctx = unknown>(
  route: string,
  handler: Handler<Ctx>,
  baseLogger: Logger = rootLogger,
): (request: Request, ctx: Ctx) => Promise<Response> {
  return async (request, ctx) => {
    const started = performance.now();
    const requestId = requestIdFrom(request);
    const log = baseLogger.child({ requestId, route });
    const summary: LogFields = {};
    const scope: RequestScope = {
      requestId,
      log,
      annotate: (fields) => Object.assign(summary, fields),
    };

    let status = 500;
    try {
      const response = await handler(request, scope, ctx);
      status = response.status;
      response.headers.set("x-request-id", requestId);
      return response;
    } catch (error) {
      log.error("unhandled_error", { error: error instanceof Error ? error : String(error) });
      return Response.json(
        { error: "Something went wrong. Please try again." },
        { status: 500, headers: { "x-request-id": requestId } },
      );
    } finally {
      log[status >= 500 ? "error" : "info"]("request", {
        method: request.method,
        status,
        ms: Math.round(performance.now() - started),
        ...summary,
      });
    }
  };
}

/** Parse a JSON body; returns undefined instead of throwing on bad JSON. */
export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}

/** A 400 response with a short, user-safe message. */
export function badRequest(message: string): Response {
  return Response.json({ error: message }, { status: 400 });
}

