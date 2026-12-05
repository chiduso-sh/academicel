/**
 * Returns the URL only if it is an absolute http(s) URL; otherwise undefined.
 *
 * Every URL that reaches an `href` or `src` comes from a third-party API or
 * from localStorage, so it is untrusted: a `javascript:` or `data:` URL there
 * is an XSS vector (audit S5). Run it through this before storing or rendering.
 *
 * Client-safe: no `server-only`, so components can use it too.
 */
export function safeUrl(raw: unknown): string | undefined {
  if (typeof raw !== "string" || raw.trim() === "") return undefined;
  try {
    const url = new URL(raw.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}
