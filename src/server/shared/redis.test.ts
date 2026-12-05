import { Redis } from "@upstash/redis";
import { describe, expect, it } from "vitest";
import { createRedis } from "./redis";

describe("createRedis", () => {
  it("returns null when Redis is not configured", () => {
    expect(createRedis({ UPSTASH_REDIS_REST_URL: undefined, UPSTASH_REDIS_REST_TOKEN: undefined })).toBeNull();
  });

  it("returns null when only half is configured", () => {
    expect(
      createRedis({ UPSTASH_REDIS_REST_URL: "https://example.upstash.io", UPSTASH_REDIS_REST_TOKEN: undefined }),
    ).toBeNull();
  });

  it("creates a client when both values are set", () => {
    const client = createRedis({
      UPSTASH_REDIS_REST_URL: "https://example.upstash.io",
      UPSTASH_REDIS_REST_TOKEN: "token",
    });
    expect(client).toBeInstanceOf(Redis);
  });
});
