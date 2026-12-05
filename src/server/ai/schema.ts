import "server-only";
import { z } from "zod";
import { parseWith, type Parsed } from "../shared/validation";

/** Caps on what an anonymous caller can push into a paid LLM request (audit S4). */
export const CHAT_LIMITS = {
  messageMaxChars: 4_000,
  historyMaxMessages: 20,
  /** Larger arrays are rejected outright rather than trimmed. */
  historyMaxEntries: 100,
} as const;

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

const turnSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string(),
});

/**
 * History is cleaned rather than rejected: a client that sends a stray
 * "system" turn or an empty failed reply still gets an answer, but forged
 * roles never reach the model, empty turns are dropped (the API rejects
 * them), each turn is clipped, only the last N are kept, and the
 * conversation always opens with a user turn.
 */
const historySchema = z
  .array(z.unknown())
  .max(CHAT_LIMITS.historyMaxEntries, "History is too long")
  .default([])
  .transform((entries): ChatTurn[] => {
    const turns = entries
      .map((entry) => turnSchema.safeParse(entry))
      .filter((r) => r.success)
      .map((r) => ({
        role: r.data.role,
        content: r.data.content.trim().slice(0, CHAT_LIMITS.messageMaxChars),
      }))
      .filter((t) => t.content !== "")
      .slice(-CHAT_LIMITS.historyMaxMessages);
    const firstUser = turns.findIndex((t) => t.role === "user");
    return firstUser === -1 ? [] : turns.slice(firstUser);
  });

export const chatBodySchema = z.object(
  {
    message: z
      .string({ error: "Message is required" })
      .trim()
      .min(1, "Message is required")
      .max(CHAT_LIMITS.messageMaxChars, `Message must be at most ${CHAT_LIMITS.messageMaxChars} characters`),
    history: historySchema,
  },
  { error: "Invalid request body" },
);

export type ChatBody = z.output<typeof chatBodySchema>;

export function parseChatBody(body: unknown): Parsed<ChatBody> {
  return parseWith(chatBodySchema, body);
}
