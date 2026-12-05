import { describe, expect, it } from "vitest";
import { safeUrl } from "./safe-url";

describe("safeUrl", () => {
  it("keeps absolute http and https URLs", () => {
    expect(safeUrl("https://arxiv.org/abs/2401.01234")).toBe("https://arxiv.org/abs/2401.01234");
    expect(safeUrl(" http://example.org/a ")).toBe("http://example.org/a");
  });

  it.each([
    ["javascript:alert(1)"],
    ["JAVASCRIPT:alert(1)"],
    ["data:text/html,<script>alert(1)</script>"],
    ["/relative/path"],
    ["not a url"],
    [""],
    [null],
    [42],
  ])("rejects %s", (raw) => {
    expect(safeUrl(raw)).toBeUndefined();
  });
});
