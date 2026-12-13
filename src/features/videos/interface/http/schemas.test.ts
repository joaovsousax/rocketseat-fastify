import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createVideoBodySchema,
  createVideoResponseSchema,
  listVideosResponseSchema,
  videoParamsSchema,
  videoResponseSchema,
  videoSchema,
} from "./schemas";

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

  it("parses the video contract", () => {
    const parsed = videoSchema.parse({
      ...baseVideo,
      videoUrl: VIDEO_URL,
      videoId: "dQw4w9WgXcQ",
    });

    assert.equal(parsed.videoId, "dQw4w9WgXcQ");
  });

  it("rejects invalid URLs", () => {
    assert.throws(() =>
      videoSchema.parse({
        ...baseVideo,
        videoUrl: "not-a-url",
        videoId: "dQw4w9WgXcQ",
      }),
    );
  });
});

describe("video response collections", () => {
  const video = {
    id: "video-id",
    createdBy: "user-id",
    createdAt: new Date("2024-01-01T00:00:00.000Z"),
    updatedAt: new Date("2024-01-01T00:00:00.000Z"),
    videoUrl: VIDEO_URL,
    videoId: "dQw4w9WgXcQ",
  };

  it("parses the single video response schema", () => {
    assert.deepEqual(videoResponseSchema.parse(video), video);
  });

  it("parses the created video response schema", () => {
    assert.deepEqual(createVideoResponseSchema.parse(video), video);
  });

  it("parses the list response schema", () => {
    assert.deepEqual(listVideosResponseSchema.parse([video]), [video]);
  });

  it("rejects an invalid item inside the list response", () => {
    assert.throws(() =>
      listVideosResponseSchema.parse([{ ...video, videoUrl: "not-a-url" }]),
    );
  });
});
