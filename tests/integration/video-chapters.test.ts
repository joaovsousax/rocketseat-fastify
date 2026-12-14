import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { Chapter } from "@features/chapters/domain/chapter";
import { Video } from "@features/videos/domain/video";
import { buildInMemoryApp, createTestUserAndToken, authHeaders } from "../helpers/app";

const VIDEO_URL = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";

function makeVideo(id = "video-id", createdBy = "test-user-id") {
  return Video.toEntity({
    id,
    createdBy,
    createdAt: new Date("2024-01-01T00:00:00.000Z"),
    updatedAt: new Date("2024-01-01T00:00:00.000Z"),
    videoUrl: VIDEO_URL,
    videoId: "dQw4w9WgXcQ",
  });
}

function makeChapter(videoId: string, content = "00:00 Introdução") {
  return Chapter.toEntity({
    id: "chapter-id",
    videoId,
    content,
    createdAt: new Date("2024-01-01T00:00:00.000Z"),
    updatedAt: new Date("2024-01-01T00:00:00.000Z"),
  });
}

describe("Video chapters API (integration)", () => {
  let context: Awaited<ReturnType<typeof buildInMemoryApp>>;
  let auth: Awaited<ReturnType<typeof createTestUserAndToken>>;

  beforeEach(async () => {
    context = await buildInMemoryApp();
    auth = await createTestUserAndToken(context.repositories);
  });

  afterEach(async () => {
    await context.app.close();
  });

  describe("POST /api/v1/videos/:id/chapters", () => {
    it("generates and stores chapters for the video URL", async () => {
      const video = makeVideo("video-id", auth.user.id);
      context.repositories.videosRepository.seed(video);

      const response = await context.app.inject({
        method: "POST",
        url: `/api/v1/videos/${video.id}/chapters`,
        headers: authHeaders(auth.token),
      });

      assert.equal(response.statusCode, 201);
      assert.deepEqual(context.chapterGenerator.calls, [VIDEO_URL]);

      const body = response.json();

      assert.equal(body.videoId, video.id);
      assert.equal(
        body.content,
        "00:00 Introdução\n02:00 Conteúdo principal",
      );
      assert.ok(body.id);
      assert.ok(body.createdAt);
      assert.ok(body.updatedAt);

      const persisted =
        await context.repositories.chaptersRepository.getChaptersByVideoId(
          video.id,
        );

      assert.equal(persisted?.content, body.content);
    });

    it("returns 404 when the video does not exist", async () => {
      const response = await context.app.inject({
        method: "POST",
        url: "/api/v1/videos/missing-video/chapters",
        headers: authHeaders(auth.token),
      });

      assert.equal(response.statusCode, 404);
      assert.deepEqual(response.json(), { message: "Video not found." });
      assert.deepEqual(context.chapterGenerator.calls, []);
    });

    it("returns 409 when the video already has active chapters", async () => {
      const video = makeVideo("video-id", auth.user.id);
      context.repositories.videosRepository.seed(video);
      context.repositories.chaptersRepository.seed(makeChapter(video.id));

      const response = await context.app.inject({
        method: "POST",
        url: `/api/v1/videos/${video.id}/chapters`,
        headers: authHeaders(auth.token),
      });

      assert.equal(response.statusCode, 409);
      assert.deepEqual(response.json(), {
        message: "Video already has chapters.",
      });
      assert.deepEqual(context.chapterGenerator.calls, []);
    });

    it("allows new chapters after the previous ones were deleted", async () => {
      const video = makeVideo("video-id", auth.user.id);
      context.repositories.videosRepository.seed(video);
      context.repositories.chaptersRepository.seed(makeChapter(video.id), {
        deletedAt: new Date(),
      });

      const response = await context.app.inject({
        method: "POST",
        url: `/api/v1/videos/${video.id}/chapters`,
        headers: authHeaders(auth.token),
      });

      assert.equal(response.statusCode, 201);
      assert.equal(context.chapterGenerator.calls.length, 1);
    });
  });

  describe("GET /api/v1/videos/:id/chapters", () => {
    it("returns the active chapters", async () => {
      const video = makeVideo("video-id", auth.user.id);
      context.repositories.videosRepository.seed(video);
      context.repositories.chaptersRepository.seed(
        makeChapter(video.id, "00:00 Capítulo salvo"),
      );

      const response = await context.app.inject({
        method: "GET",
        url: `/api/v1/videos/${video.id}/chapters`,
        headers: authHeaders(auth.token),
      });

      assert.equal(response.statusCode, 200);
      assert.equal(response.json().content, "00:00 Capítulo salvo");
      assert.equal(response.json().videoId, video.id);
    });

    it("returns 404 when the video does not exist", async () => {
      const response = await context.app.inject({
        method: "GET",
        url: "/api/v1/videos/missing-video/chapters",
        headers: authHeaders(auth.token),
      });

      assert.equal(response.statusCode, 404);
      assert.deepEqual(response.json(), { message: "Video not found." });
    });

    it("returns 404 when the video has no active chapters", async () => {
      const video = makeVideo("video-id", auth.user.id);
      context.repositories.videosRepository.seed(video);

      const response = await context.app.inject({
        method: "GET",
        url: `/api/v1/videos/${video.id}/chapters`,
        headers: authHeaders(auth.token),
      });

      assert.equal(response.statusCode, 404);
      assert.deepEqual(response.json(), { message: "Chapters not found." });
    });
  });

  describe("DELETE /api/v1/videos/:id/chapters", () => {
    it("soft deletes the chapters and allows generating new ones", async () => {
      const video = makeVideo("video-id", auth.user.id);
      const chapters = makeChapter(video.id);
      context.repositories.videosRepository.seed(video);
      context.repositories.chaptersRepository.seed(chapters);

      const deleteResponse = await context.app.inject({
        method: "DELETE",
        url: `/api/v1/videos/${video.id}/chapters`,
        headers: authHeaders(auth.token),
      });

      assert.equal(deleteResponse.statusCode, 204);
      assert.equal(deleteResponse.body, "");

      const getResponse = await context.app.inject({
        method: "GET",
        url: `/api/v1/videos/${video.id}/chapters`,
        headers: authHeaders(auth.token),
      });

      assert.equal(getResponse.statusCode, 404);

      const recreatedResponse = await context.app.inject({
        method: "POST",
        url: `/api/v1/videos/${video.id}/chapters`,
        headers: authHeaders(auth.token),
      });

      assert.equal(recreatedResponse.statusCode, 201);
      assert.notEqual(recreatedResponse.json().id, chapters.id);
    });

    it("returns 404 when the video does not exist", async () => {
      const response = await context.app.inject({
        method: "DELETE",
        url: "/api/v1/videos/missing-video/chapters",
        headers: authHeaders(auth.token),
      });

      assert.equal(response.statusCode, 404);
      assert.deepEqual(response.json(), { message: "Video not found." });
    });

    it("returns 404 when there are no active chapters", async () => {
      const video = makeVideo("video-id", auth.user.id);
      context.repositories.videosRepository.seed(video);

      const response = await context.app.inject({
        method: "DELETE",
        url: `/api/v1/videos/${video.id}/chapters`,
        headers: authHeaders(auth.token),
      });

      assert.equal(response.statusCode, 404);
      assert.deepEqual(response.json(), { message: "Chapters not found." });
    });
  });
});
