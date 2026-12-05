/**
 * Runs once when a server instance starts, before it handles requests.
 * Validating the env here means a bad deploy fails at boot with a clear
 * message instead of on the first request that needs the bad value.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { getEnv } = await import("./server/shared/env");
    getEnv();
  }
}
