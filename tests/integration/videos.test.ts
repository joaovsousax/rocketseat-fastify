import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { Video } from "@features/videos/domain/video";
import { buildInMemoryApp } from "../helpers/app";

const VIDEO_URL = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
const VIDEO_ID = "dQw4w9WgXcQ";

const OLDER = new Date("2024-01-01T00:00:00.000Z");
const NEWER = new Date("2024-02-01T00:00:00.000Z");

function makeVideo(id: string, createdAt: Date) {
  return Video.toEntity({
    id,
    createdBy: "test-user-id",
    createdAt,
    updatedAt: createdAt,
    videoUrl: VIDEO_URL,
    videoId: VIDEO_ID,
  });
}

describe("Videos API (integration)", () => {
  let context: Awaited<ReturnType<typeof buildInMemoryApp>>;

  beforeEach(async () => {
    context = await buildInMemoryApp();
  });

  afterEach(async () => {
    await context.app.close();
  });

  describe("POST /api/v2/video", () => {
    it("creates a video and returns the video contract", async () => {
      const response = await context.app.inject({
        method: "POST",
        url: "/api/v2/video",
        payload: { url: VIDEO_URL },
      });

      assert.equal(response.statusCode, 201);

      const body = response.json();

      assert.equal(body.createdBy, "mock-id");
      assert.equal(body.videoUrl, VIDEO_URL);
      assert.equal(body.videoId, VIDEO_ID);
      assert.ok(!Number.isNaN(Date.parse(body.createdAt)));
      assert.equal(context.repositories.videosRepository.size, 1);
    });

    it("returns 400 when the URL is invalid", async () => {
      const response = await context.app.inject({
        method: "POST",
        url: "/api/v2/video",
        payload: { url: "not-a-url" },
      });

      assert.equal(response.statusCode, 400);
      assert.equal(response.json().message, "Validation error.");
      assert.equal(context.repositories.videosRepository.size, 0);
    });
  });

  describe("GET /api/v2/video", () => {
    it("returns an empty list when there are no videos", async () => {
      const response = await context.app.inject({
        method: "GET",
        url: "/api/v2/video",
      });

      assert.equal(response.statusCode, 200);
      assert.deepEqual(response.json(), []);
    });

    it("returns videos ordered by creation date using the video contract", async () => {
      context.repositories.videosRepository.seed(
        makeVideo("older", OLDER),
        makeVideo("newer", NEWER),
      );

      const response = await context.app.inject({
        method: "GET",
        url: "/api/v2/video",
      });

      assert.equal(response.statusCode, 200);

      const body = response.json();

      assert.deepEqual(
        body.map((video: { id: string }) => video.id),
        ["newer", "older"],
      );
      assert.deepEqual(Object.keys(body[0]).sort(), [
        "createdAt",
        "createdBy",
        "id",
        "updatedAt",
        "videoId",
        "videoUrl",
      ]);
    });
  });

  describe("GET /api/v2/video/:id", () => {
    it("returns the video using the video contract", async () => {
      const video = makeVideo("video-2", OLDER);
      context.repositories.videosRepository.seed(video);

      const response = await context.app.inject({
        method: "GET",
        url: "/api/v2/video/video-2",
      });

      assert.equal(response.statusCode, 200);

      const body = response.json();

      assert.equal(body.id, video.id);
      assert.equal(body.videoUrl, video.videoUrl);
      assert.equal(body.videoId, video.videoId);
    });

    it("returns 404 when the video does not exist", async () => {
      const response = await context.app.inject({
        method: "GET",
        url: "/api/v2/video/unknown-id",
      });

      assert.equal(response.statusCode, 404);
      assert.deepEqual(response.json(), { message: "Video not found." });
    });
  });
});
