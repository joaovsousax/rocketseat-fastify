import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Video } from "../../domain/video";
import { toVideoOutputDTO } from "./video.mapper";

describe("toVideoOutputDTO", () => {
  it("maps a video entity to the output contract", () => {
    const video = Video.toEntity({
      id: "video-id",
      createdBy: "user-id",
      createdAt: new Date("2024-01-01T00:00:00.000Z"),
      updatedAt: new Date("2024-01-02T00:00:00.000Z"),
      videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      videoId: "dQw4w9WgXcQ",
    });

    assert.deepEqual(toVideoOutputDTO(video), {
      id: "video-id",
      createdBy: "user-id",
      createdAt: new Date("2024-01-01T00:00:00.000Z"),
      updatedAt: new Date("2024-01-02T00:00:00.000Z"),
      videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      videoId: "dQw4w9WgXcQ",
    });
  });
});
