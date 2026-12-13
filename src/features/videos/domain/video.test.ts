import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Video } from "./video";

const VIDEO_URL = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";

describe("Video", () => {
  it("creates a video with generated id, extracted video id and timestamps", () => {
    const before = Date.now();

    const video = Video.create({
      videoUrl: VIDEO_URL,
      createdBy: "user-id",
    });

    const after = Date.now();

    assert.equal(video.createdBy, "user-id");
    assert.equal(video.videoUrl, VIDEO_URL);
    assert.equal(video.videoId, "dQw4w9WgXcQ");
    assert.equal(typeof video.id, "string");
    assert.ok(video.id.length > 0);
    assert.equal(video.createdAt, video.updatedAt);
    assert.ok(video.createdAt.getTime() >= before);
    assert.ok(video.createdAt.getTime() <= after);
  });

  it("rehydrates an existing video through toEntity", () => {
    const props = {
      id: "video-id",
      createdBy: "user-id",
      createdAt: new Date("2024-01-01T00:00:00.000Z"),
      updatedAt: new Date("2024-01-02T00:00:00.000Z"),
      videoUrl: VIDEO_URL,
      videoId: "dQw4w9WgXcQ",
    };

    const video = Video.toEntity(props);

    assert.ok(video instanceof Video);
    assert.deepEqual(
      {
        id: video.id,
        createdBy: video.createdBy,
        createdAt: video.createdAt,
        updatedAt: video.updatedAt,
        videoUrl: video.videoUrl,
        videoId: video.videoId,
      },
      props,
    );
  });
});
