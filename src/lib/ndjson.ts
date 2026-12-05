/**
 * Buffered NDJSON line reading (ADR-0003). A network read can end anywhere,
 * including mid-line or mid-character, so a partial trailing line waits for
 * the next chunk. Refit of the branch's SSE parser.
 *
 * Client-safe.
 */

export function createLineSplitter(onLine: (line: string) => void) {
  let buffer = "";
  return {
    push(chunk: string) {
      buffer += chunk;
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? "";
      for (const line of lines) if (line.trim()) onLine(line);
    },
    /** Emit a final line that had no trailing newline. */
    flush() {
      if (buffer.trim()) onLine(buffer);
      buffer = "";
    },
  };
}

/**
 * Read an NDJSON body, calling `onValue` with each parsed line in order.
 * Malformed lines are skipped rather than ending the stream.
 */
export async function readNdjson(body: ReadableStream<Uint8Array>, onValue: (value: unknown) => void): Promise<void> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  const splitter = createLineSplitter((line) => {
    let value: unknown;
    try {
      value = JSON.parse(line);
    } catch {
      return;
    }
    onValue(value);
  });

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      splitter.push(decoder.decode(value, { stream: true }));
    }
    splitter.push(decoder.decode());
    splitter.flush();
  } finally {
    reader.releaseLock();
  }
}
