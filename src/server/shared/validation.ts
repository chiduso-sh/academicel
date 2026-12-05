import "server-only";
import type { z } from "zod";

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

/** Run a Zod schema and keep only the first issue's message, which is written to be user-safe. */
export function parseWith<S extends z.ZodType>(schema: S, input: unknown): Parsed<z.output<S>> {
  const result = schema.safeParse(input);
  if (result.success) return { ok: true, value: result.data };
  return { ok: false, error: result.error.issues[0]?.message ?? "Invalid request" };
}
