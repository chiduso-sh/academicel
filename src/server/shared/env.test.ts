import { describe, expect, it } from "vitest";
import { EnvError, parseEnv } from "./env";

describe("parseEnv", () => {
  it("accepts an empty env and applies defaults", () => {
    const env = parseEnv({});
    expect(env.NODE_ENV).toBe("development");
    expect(env.ANTHROPIC_MODEL).toBe("claude-haiku-5-5");
    expect(env.ANTHROPIC_API_KEY).toBeUndefined();
    expect(env.UPSTASH_REDIS_REST_URL).toBeUndefined();
  });

  it("treats blank values as unset", () => {
    const env = parseEnv({ ANTHROPIC_API_KEY: "  ", ANTHROPIC_MODEL: "", UPSTASH_REDIS_REST_URL: "" });
    expect(env.ANTHROPIC_API_KEY).toBeUndefined();
    expect(env.ANTHROPIC_MODEL).toBe("claude-haiku-5-5");
    expect(env.UPSTASH_REDIS_REST_URL).toBeUndefined();
  });

  it("reads the model from ANTHROPIC_MODEL", () => {
    expect(parseEnv({ ANTHROPIC_MODEL: "claude-sonnet-5-5" }).ANTHROPIC_MODEL).toBe("claude-sonnet-5-5");
  });

  it("accepts a complete Upstash pair", () => {
    const env = parseEnv({
      UPSTASH_REDIS_REST_URL: "https://example.upstash.io",
      UPSTASH_REDIS_REST_TOKEN: "token",
    });
    expect(env.UPSTASH_REDIS_REST_URL).toBe("https://example.upstash.io");
  });

  it("rejects half an Upstash pair", () => {
    expect(() => parseEnv({ UPSTASH_REDIS_REST_TOKEN: "token" })).toThrow(EnvError);
    expect(() => parseEnv({ UPSTASH_REDIS_REST_URL: "https://example.upstash.io" })).toThrow(
      /UPSTASH_REDIS_REST_URL/,
    );
  });

  it("rejects a non-https Redis URL", () => {
    expect(() =>
      parseEnv({ UPSTASH_REDIS_REST_URL: "http://example.upstash.io", UPSTASH_REDIS_REST_TOKEN: "t" }),
    ).toThrow(EnvError);
  });

  it("rejects an unknown NODE_ENV", () => {
    expect(() => parseEnv({ NODE_ENV: "staging" })).toThrow(/NODE_ENV/);
  });

  it("never puts a value in the error message", () => {
    const secret = "sk-very-secret-value";
    try {
      parseEnv({ UPSTASH_REDIS_REST_URL: secret, UPSTASH_REDIS_REST_TOKEN: secret });
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(EnvError);
      expect((error as Error).message).not.toContain(secret);
    }
  });
});
