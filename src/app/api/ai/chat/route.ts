import { NextResponse } from "next/server";
import { streamAIChat } from "@/lib/api/ai";
import { parseChatBody } from "@/server/ai/schema";
import { badRequest, readJson, withRequest } from "@/server/shared/request";

export const runtime = "nodejs";
export const maxDuration = 60;

export const POST = withRequest("/api/ai/chat", async (request, { log, annotate }) => {
  const parsed = parseChatBody(await readJson(request));
  if (!parsed.ok) return badRequest(parsed.error);
  const { message, history } = parsed.value;
  annotate({ historyTurns: history.length, messageChars: message.length });

  const encoder = new TextEncoder();
  let isClosed = false;

  const stream = new ReadableStream({
    async start(controller) {
      try {
        for await (const chunk of streamAIChat(message, history)) {
          if (isClosed) break;
          const data = `data: ${JSON.stringify({ text: chunk })}\n\n`;
          controller.enqueue(encoder.encode(data));
        }
        if (!isClosed) {
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();
        }
      } catch (error) {
        log.error("chat_stream_failed", { error: error instanceof Error ? error : String(error) });
        if (!isClosed) {
          const errMsg = `data: ${JSON.stringify({ text: "\n\nSorry, I encountered an error. Please try again." })}\n\n`;
          controller.enqueue(encoder.encode(errMsg));
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();
        }
      }
    },
    cancel() {
      isClosed = true;
    },
  });

  return new NextResponse(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
});
