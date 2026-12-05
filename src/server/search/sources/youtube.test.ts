import { describe, expect, it } from "vitest";
import sample from "./__fixtures__/youtube-search.json";
import { adapterContext, fakeFetch } from "../testing";
import { createYouTubeAdapter, parseYouTubeResponse } from "./youtube";

// `youtube-search.json` is hand-written from the search.list API reference
// (no key was available to record a real reply). Re-record it once
// YOUTUBE_API_KEY exists.

describe("parseYouTubeResponse", () => {
  it("maps video results and skips channels and playlists", () => {
    const works = parseYouTubeResponse(sample);
    expect(works).toEqual([
      {
        id: "youtube:aBcD3fGh1Jk",
        videoId: "aBcD3fGh1Jk",
        title: "Mindfulness & Anxiety: What the Evidence Says",
        authors: [{ name: "Example University" }],
        channelName: "Example University",
        abstract: "A lecture on randomised trials of mindfulness-based therapy 'MBCT'.",
        url: "https://www.youtube.com/watch?v=aBcD3fGh1Jk",
        source: "youtube",
        sourceType: "video",
        publishedDate: "2023-04-11",
        thumbnailUrl: "https://i.ytimg.com/vi/aBcD3fGh1Jk/hqdefault.jpg",
      },
    ]);
  });

  it("rejects a malformed video id rather than building a URL from it", () => {
    const works = parseYouTubeResponse({
      items: [{ id: { videoId: "x&list=evil" }, snippet: { title: "T" } }],
    });
    expect(works).toEqual([]);
  });

  it("drops an unsafe thumbnail URL", () => {
    const [work] = parseYouTubeResponse({
      items: [
        { id: { videoId: "aBcD3fGh1Jk" }, snippet: { title: "T", thumbnails: { high: { url: "javascript:x" } } } },
      ],
    });
    expect(work.thumbnailUrl).toBeUndefined();
  });

  it("treats a missing items list as no results", () => {
    expect(parseYouTubeResponse({ kind: "youtube#searchListResponse" })).toEqual([]);
  });
});

describe("createYouTubeAdapter", () => {
  it("is disabled without a key and never calls the API", async () => {
    const { fetch, calls } = fakeFetch(() => Response.json(sample));
    const adapter = createYouTubeAdapter({});
    expect(adapter.enabled()).toBe(false);
    expect(await adapter.search("x", adapterContext(fetch))).toEqual([]);
    expect(calls).toEqual([]);
  });

  it("searches for lectures with the key", async () => {
    const { fetch, calls } = fakeFetch(() => Response.json(sample));
    const adapter = createYouTubeAdapter({ apiKey: "yt-key" });
    expect(adapter.enabled()).toBe(true);
    expect(await adapter.search("mindfulness anxiety", adapterContext(fetch))).toHaveLength(1);
    const url = new URL(calls[0]);
    expect(url.searchParams.get("q")).toBe("mindfulness anxiety lecture");
    expect(url.searchParams.get("type")).toBe("video");
    expect(url.searchParams.get("key")).toBe("yt-key");
  });

  it("throws on an error status, without the key in the message", async () => {
    const { fetch } = fakeFetch(() => new Response("{}", { status: 403 }));
    await expect(createYouTubeAdapter({ apiKey: "yt-key" }).search("x", adapterContext(fetch))).rejects.toThrow(
      /^youtube responded 403$/,
    );
  });
});
