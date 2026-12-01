import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { extractVideoId, extractYoutubeId } from "./youtube";

const VIDEO_ID = "dQw4w9WgXcQ";

describe("extractVideoId", () => {
  const supportedUrls = [
    `https://www.youtube.com/watch?v=${VIDEO_ID}`,
    `https://youtube.com/watch?v=${VIDEO_ID}`,
    `https://youtu.be/${VIDEO_ID}`,
    `https://www.youtube.com/embed/${VIDEO_ID}`,
    `https://www.youtube.com/v/${VIDEO_ID}`,
    `https://www.youtube.com/shorts/${VIDEO_ID}`,
  ];

  for (const url of supportedUrls) {
    it(`extracts the ID from ${url}`, () => {
      assert.equal(extractVideoId(url), VIDEO_ID);
    });
  }

  it("ignores extra query parameters and timestamps", () => {
    assert.equal(
      extractVideoId(`https://www.youtube.com/watch?v=${VIDEO_ID}&t=42s`),
      VIDEO_ID,
    );
  });

  it("returns the original value for unsupported URLs", () => {
    const url = "https://example.com/video/dQw4w9WgXcQ";

    assert.equal(extractVideoId(url), url);
  });

  it("returns the original value when the ID has an invalid length", () => {
    const url = "https://youtu.be/too-short";

    assert.equal(extractVideoId(url), url);
  });

  it("keeps the deprecated extractYoutubeId alias working", () => {
    assert.equal(extractYoutubeId, extractVideoId);
    assert.equal(
      extractYoutubeId(`https://youtu.be/${VIDEO_ID}`),
      VIDEO_ID,
    );
  });
});
