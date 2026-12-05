import "server-only";

/**
 * Structured JSON logs: one object per line, so Vercel's log viewer and any
 * log drain can filter on fields (D26).
 *
 * Privacy (D17): fields that could hold what a user typed (queries, chat
 * messages, prompts) or a secret are dropped before writing, whatever the
 * caller passes. Log counts and lengths instead.
 */

export type LogLevel = "info" | "warn" | "error";
export type LogFields = Record<string, unknown>;

export interface Logger {
  info(event: string, fields?: LogFields): void;
  warn(event: string, fields?: LogFields): void;
  error(event: string, fields?: LogFields): void;
  /** A logger that adds `fields` to every line it writes. */
  child(fields: LogFields): Logger;
}

const REDACTED_KEYS = new Set(
  [
    // user text
    "q",
    "query",
    "message",
    "messages",
    "history",
    "prompt",
    "content",
    "text",
    // secrets
    "apikey",
    "api_key",
    "authorization",
    "cookie",
    "password",
    "secret",
    "token",
  ].map((k) => k.toLowerCase()),
);

function isRedacted(key: string): boolean {
  return REDACTED_KEYS.has(key.toLowerCase());
}

function serializeError(error: Error): LogFields {
  return { name: error.name, message: error.message, stack: error.stack };
}

function clean(fields: LogFields): LogFields {
  const out: LogFields = {};
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined || isRedacted(key)) continue;
    out[key] = value instanceof Error ? serializeError(value) : value;
  }
  return out;
}

export type LogWriter = (line: string) => void;

const defaultWriter: LogWriter = (line) => console.log(line);

export function createLogger(base: LogFields = {}, write: LogWriter = defaultWriter): Logger {
  const baseFields = clean(base);

  const log = (level: LogLevel, event: string, fields: LogFields = {}) => {
    write(
      JSON.stringify({
        ts: new Date().toISOString(),
        level,
        event,
        ...baseFields,
        ...clean(fields),
      }),
    );
  };

  return {
    info: (event, fields) => log("info", event, fields),
    warn: (event, fields) => log("warn", event, fields),
    error: (event, fields) => log("error", event, fields),
    child: (fields) => createLogger({ ...baseFields, ...fields }, write),
  };
}

export const logger = createLogger();
