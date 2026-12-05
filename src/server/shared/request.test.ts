import { describe, expect, it } from "vitest";
import { createLogger } from "./logger";
import { readJson, withRequest } from "./request";

function setup() {
  const lines: Record<string, unknown>[] = [];
  const logger = createLogger({}, (line) => lines.push(JSON.parse(line)));
  return { lines, logger };
}

describe("withRequest", () => {
  it("logs exactly one summary line with status, duration and annotations", async () => {
    const { lines, logger } = setup();
    const handler = withRequest(
      "/api/test",
      async (_req, { annotate }) => {
        annotate({ results: 4 });
        return Response.json({ ok: true }, { status: 201 });
      },
      logger,
    );

    const response = await handler(new Request("https://x.test/api/test"), {});
    expect(response.status).toBe(201);

    const summaries = lines.filter((l) => l.event === "request");
    expect(summaries).toHaveLength(1);
    expect(summaries[0]).toMatchObject({ route: "/api/test", method: "GET", status: 201, results: 4 });
    expect(typeof summaries[0].ms).toBe("number");
  });

  it("uses Vercel's request id and echoes it in the response", async () => {
    const { lines, logger } = setup();
    const handler = withRequest("/api/test", async () => new Response("ok"), logger);
    const response = await handler(
      new Request("https://x.test", { headers: { "x-vercel-id": "fra1::abc" } }),
      {},
    );
    expect(response.headers.get("x-request-id")).toBe("fra1::abc");
    expect(lines[0].requestId).toBe("fra1::abc");
  });

  it("generates a request id when the platform gives none", async () => {
    const { logger } = setup();
    const handler = withRequest("/api/test", async () => new Response("ok"), logger);
    const response = await handler(new Request("https://x.test"), {});
    expect(response.headers.get("x-request-id")).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("turns a thrown error into a generic 500 and logs it", async () => {
    const { lines, logger } = setup();
    const handler = withRequest(
      "/api/test",
      async () => {
        throw new Error("database password is hunter2");
      },
      logger,
    );
    const response = await handler(new Request("https://x.test"), {});
    expect(response.status).toBe(500);
    const body = await response.json();
    expect(JSON.stringify(body)).not.toContain("hunter2");
    expect(lines.some((l) => l.event === "unhandled_error")).toBe(true);
    expect(lines.find((l) => l.event === "request")).toMatchObject({ status: 500, level: "error" });
  });
});

describe("readJson", () => {
  it("returns the parsed body", async () => {
    const req = new Request("https://x.test", { method: "POST", body: '{"a":1}' });
    expect(await readJson(req)).toEqual({ a: 1 });
  });

  it("returns undefined for malformed JSON instead of throwing (audit S7)", async () => {
    const req = new Request("https://x.test", { method: "POST", body: "{not json" });
    expect(await readJson(req)).toBeUndefined();
  });
});
