import { describe, expect, it } from "vitest";
import { QUERY_MAX_CHARS, normalizeQuery, parseSearchParams } from "./schema";

const params = (q?: string) => new URLSearchParams(q === undefined ? "" : { q });

describe("normalizeQuery", () => {
  it("trims, collapses whitespace and applies NFKC", () => {
    expect(normalizeQuery("  deep\t\n learning  ")).toBe("deep learning");
    expect(normalizeQuery("ﬁne-tuning")).toBe("fine-tuning");
  });
});

describe("parseSearchParams", () => {
  it("returns the normalized query", () => {
    expect(parseSearchParams(params("  CRISPR   off-target "))).toEqual({
      ok: true,
      value: { q: "CRISPR off-target" },
    });
  });

  it("rejects a missing or blank query", () => {
    expect(parseSearchParams(params())).toEqual({ ok: false, error: "Query parameter is required" });
    expect(parseSearchParams(params("   "))).toEqual({ ok: false, error: "Query parameter is required" });
  });

  it("rejects a query over the cap (audit S4)", () => {
    const result = parseSearchParams(params("a".repeat(QUERY_MAX_CHARS + 1)));
    expect(result).toEqual({ ok: false, error: `Query must be at most ${QUERY_MAX_CHARS} characters` });
  });

  it("measures the cap after normalization", () => {
    const padded = `  ${"a".repeat(QUERY_MAX_CHARS)}  `;
    expect(parseSearchParams(params(padded)).ok).toBe(true);
  });
});
