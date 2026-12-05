import { describe, expect, it } from "vitest";
import { createLineSplitter, readNdjson } from "./ndjson";

/** A body that delivers the given byte chunks one read at a time. */
function bodyOf(...chunks: (string | Uint8Array)[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      for (const c of chunks) controller.enqueue(typeof c === "string" ? encoder.encode(c) : c);
      controller.close();
    },
  });
}

describe("createLineSplitter", () => {
  it("joins a line split across chunks and skips blank lines", () => {
    const lines: string[] = [];
    const s = createLineSplitter((l) => lines.push(l));
    s.push('{"a":');
    s.push("1}\n\n{\"b\"");
    s.push(":2}\r\n");
    s.flush();
    expect(lines).toEqual(['{"a":1}', '{"b":2}']);
  });

  it("emits a last line without a trailing newline on flush", () => {
    const lines: string[] = [];
    const s = createLineSplitter((l) => lines.push(l));
    s.push('{"end":true}');
    expect(lines).toEqual([]);
    s.flush();
    expect(lines).toEqual(['{"end":true}']);
  });
});

describe("readNdjson", () => {
  it("parses each line in order across awkward chunk boundaries", async () => {
    const values: unknown[] = [];
    await readNdjson(bodyOf('{"type":"a"}\n{"ty', 'pe":"b"}\n', '{"type":"c"}'), (v) => values.push(v));
    expect(values).toEqual([{ type: "a" }, { type: "b" }, { type: "c" }]);
  });

  it("handles a multi-byte character split between reads", async () => {
    const bytes = new TextEncoder().encode('{"text":"café — ✓"}\n');
    const cut = bytes.indexOf(0xc3) + 1; // inside the two-byte "é"
    const values: unknown[] = [];
    await readNdjson(bodyOf(bytes.slice(0, cut), bytes.slice(cut)), (v) => values.push(v));
    expect(values).toEqual([{ text: "café — ✓" }]);
  });

  it("skips a malformed line and keeps reading", async () => {
    const values: unknown[] = [];
    await readNdjson(bodyOf('{"ok":1}\nnot json\n{"ok":2}\n'), (v) => values.push(v));
    expect(values).toEqual([{ ok: 1 }, { ok: 2 }]);
  });
});
