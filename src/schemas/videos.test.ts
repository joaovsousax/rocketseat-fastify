import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createVideoBodySchema,
  legacyVideoSchema,
  videoParamsSchema,
  videoSchema,
} from "./videos";

const VIDEO_URL = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";

describe("createVideoBodySchema", () => {
  it("accepts a valid URL", () => {
    assert.deepEqual(createVideoBodySchema.parse({ url: VIDEO_URL }), {
      url: VIDEO_URL,
    });
  });

  it("rejects a missing URL", () => {
    assert.throws(() => createVideoBodySchema.parse({}));
  });

  it("rejects invalid URLs", () => {
    assert.throws(() => createVideoBodySchema.parse({ url: "not-a-url" }));
  });

  it("rejects non-object payloads", () => {
    assert.throws(() => createVideoBodySchema.parse(VIDEO_URL));
  });
});

describe("videoParamsSchema", () => {
  it("accepts a non-empty id", () => {
    assert.deepEqual(videoParamsSchema.parse({ id: "video-id" }), {
      id: "video-id",
    });
  });

  it("rejects an empty id", () => {
    assert.throws(() => videoParamsSchema.parse({ id: "" }));
  });
});

describe("video response schemas", () => {
  const baseVideo = {
    id: "video-id",
    createdBy: "user-id",
    createdAt: new Date("2024-01-01T00:00:00.000Z"),
    updatedAt: new Date("2024-01-01T00:00:00.000Z"),
  };

  it("parses the legacy (v1) contract", () => {
    const parsed = legacyVideoSchema.parse({
      ...baseVideo,
      youtubeUrl: VIDEO_URL,
      youtubeId: "dQw4w9WgXcQ",
    });

    assert.equal(parsed.youtubeId, "dQw4w9WgXcQ");
  });

  it("parses the v2 contract", () => {
    const parsed = videoSchema.parse({
      ...baseVideo,
      videoUrl: VIDEO_URL,
      videoId: "dQw4w9WgXcQ",
    });

    assert.equal(parsed.videoId, "dQw4w9WgXcQ");
  });

  it("rejects invalid URLs in both contracts", () => {
    assert.throws(() =>
      legacyVideoSchema.parse({
        ...baseVideo,
        youtubeUrl: "not-a-url",
        youtubeId: "dQw4w9WgXcQ",
      }),
    );

    assert.throws(() =>
      videoSchema.parse({
        ...baseVideo,
        videoUrl: "not-a-url",
        videoId: "dQw4w9WgXcQ",
      }),
    );
  });
});
