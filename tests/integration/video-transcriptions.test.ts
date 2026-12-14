import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { Transcription } from "@features/transcriptions/domain/transcription";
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

function makeTranscription(videoId: string, content = "Transcrição existente.") {
  return Transcription.toEntity({
    id: "transcription-id",
    videoId,
    content,
    createdAt: new Date("2024-01-01T00:00:00.000Z"),
    updatedAt: new Date("2024-01-01T00:00:00.000Z"),
  });
}

describe("Video transcriptions API (integration)", () => {
  let context: Awaited<ReturnType<typeof buildInMemoryApp>>;
  let auth: Awaited<ReturnType<typeof createTestUserAndToken>>;
  let adminAuth: Awaited<ReturnType<typeof createTestUserAndToken>>;

  beforeEach(async () => {
    context = await buildInMemoryApp({
      transcriptionContent: "Transcrição de teste em pt-BR.",
    });
    auth = await createTestUserAndToken(context.repositories);
    adminAuth = await createTestUserAndToken(context.repositories, { role: "admin", email: "admin@example.com" });
  });

  afterEach(async () => {
    await context.app.close();
  });

  describe("POST /api/v1/videos/:id/transcriptions", () => {
    it("generates and stores a transcription for the video URL", async () => {
      const video = makeVideo("video-id", adminAuth.user.id);
      context.repositories.videosRepository.seed(video);

      const response = await context.app.inject({
        method: "POST",
        url: `/api/v1/videos/${video.id}/transcriptions`,
        headers: authHeaders(adminAuth.token),
      });

      assert.equal(response.statusCode, 201);
      assert.deepEqual(context.transcriber.calls, [VIDEO_URL]);

      const body = response.json();

      assert.equal(body.videoId, video.id);
      assert.equal(body.content, "Transcrição de teste em pt-BR.");
      assert.ok(body.id);
      assert.ok(body.createdAt);
      assert.ok(body.updatedAt);

      const persisted =
        await context.repositories.transcriptionsRepository.getTranscriptionByVideoId(
          video.id,
        );

      assert.equal(persisted?.content, body.content);
    });

    it("returns 404 when the video does not exist", async () => {
      const response = await context.app.inject({
        method: "POST",
        url: "/api/v1/videos/missing-video/transcriptions",
        headers: authHeaders(adminAuth.token),
      });

      assert.equal(response.statusCode, 404);
      assert.deepEqual(response.json(), { message: "Video not found." });
      assert.deepEqual(context.transcriber.calls, []);
    });

    it("returns 409 when the video already has an active transcription", async () => {
      const video = makeVideo("video-id", adminAuth.user.id);
      context.repositories.videosRepository.seed(video);
      context.repositories.transcriptionsRepository.seed(
        makeTranscription(video.id),
      );

      const response = await context.app.inject({
        method: "POST",
        url: `/api/v1/videos/${video.id}/transcriptions`,
        headers: authHeaders(adminAuth.token),
      });

      assert.equal(response.statusCode, 409);
      assert.deepEqual(response.json(), {
        message: "Video already has a transcription.",
      });
      assert.deepEqual(context.transcriber.calls, []);
    });

    it("allows a new transcription after the previous one was deleted", async () => {
      const video = makeVideo("video-id", adminAuth.user.id);
      context.repositories.videosRepository.seed(video);
      context.repositories.transcriptionsRepository.seed(
        makeTranscription(video.id),
        { deletedAt: new Date() },
      );

      const response = await context.app.inject({
        method: "POST",
        url: `/api/v1/videos/${video.id}/transcriptions`,
        headers: authHeaders(adminAuth.token),
      });

      assert.equal(response.statusCode, 201);
      assert.equal(context.transcriber.calls.length, 1);
    });

    it("returns 403 when user is not admin", async () => {
      const video = makeVideo("video-id", adminAuth.user.id);
      context.repositories.videosRepository.seed(video);

      const response = await context.app.inject({
        method: "POST",
        url: `/api/v1/videos/${video.id}/transcriptions`,
        headers: authHeaders(auth.token),
      });

      assert.equal(response.statusCode, 403);
      assert.equal(response.json().message, "Forbidden. Admin role required for this operation.");
    });
  });

  describe("GET /api/v1/videos/:id/transcriptions", () => {
    it("returns the active transcription", async () => {
      const video = makeVideo("video-id", auth.user.id);
      context.repositories.videosRepository.seed(video);
      context.repositories.transcriptionsRepository.seed(
        makeTranscription(video.id, "Transcrição salva."),
      );

      const response = await context.app.inject({
        method: "GET",
        url: `/api/v1/videos/${video.id}/transcriptions`,
        headers: authHeaders(auth.token),
      });

      assert.equal(response.statusCode, 200);
      assert.equal(response.json().content, "Transcrição salva.");
      assert.equal(response.json().videoId, video.id);
    });

    it("returns 404 when the video does not exist", async () => {
      const response = await context.app.inject({
        method: "GET",
        url: "/api/v1/videos/missing-video/transcriptions",
        headers: authHeaders(auth.token),
      });

      assert.equal(response.statusCode, 404);
      assert.deepEqual(response.json(), { message: "Video not found." });
    });

    it("returns 404 when the video has no active transcription", async () => {
      const video = makeVideo("video-id", auth.user.id);
      context.repositories.videosRepository.seed(video);

      const response = await context.app.inject({
        method: "GET",
        url: `/api/v1/videos/${video.id}/transcriptions`,
        headers: authHeaders(auth.token),
      });

      assert.equal(response.statusCode, 404);
      assert.deepEqual(response.json(), {
        message: "Transcription not found.",
      });
    });
  });

  describe("DELETE /api/v1/videos/:id/transcriptions", () => {
    it("soft deletes the transcription and allows generating another one", async () => {
      const video = makeVideo("video-id", adminAuth.user.id);
      const transcription = makeTranscription(video.id);
      context.repositories.videosRepository.seed(video);
      context.repositories.transcriptionsRepository.seed(transcription);

      const deleteResponse = await context.app.inject({
        method: "DELETE",
        url: `/api/v1/videos/${video.id}/transcriptions`,
        headers: authHeaders(adminAuth.token),
      });

      assert.equal(deleteResponse.statusCode, 204);
      assert.equal(deleteResponse.body, "");

      const getResponse = await context.app.inject({
        method: "GET",
        url: `/api/v1/videos/${video.id}/transcriptions`,
        headers: authHeaders(auth.token),
      });

      assert.equal(getResponse.statusCode, 404);

      const recreatedResponse = await context.app.inject({
        method: "POST",
        url: `/api/v1/videos/${video.id}/transcriptions`,
        headers: authHeaders(adminAuth.token),
      });

      assert.equal(recreatedResponse.statusCode, 201);
      assert.notEqual(recreatedResponse.json().id, transcription.id);
    });

    it("returns 404 when the video does not exist", async () => {
      const response = await context.app.inject({
        method: "DELETE",
        url: "/api/v1/videos/missing-video/transcriptions",
        headers: authHeaders(adminAuth.token),
      });

      assert.equal(response.statusCode, 404);
      assert.deepEqual(response.json(), { message: "Video not found." });
    });

    it("returns 404 when there is no active transcription", async () => {
      const video = makeVideo("video-id", adminAuth.user.id);
      context.repositories.videosRepository.seed(video);

      const response = await context.app.inject({
        method: "DELETE",
        url: `/api/v1/videos/${video.id}/transcriptions`,
        headers: authHeaders(adminAuth.token),
      });

      assert.equal(response.statusCode, 404);
      assert.deepEqual(response.json(), {
        message: "Transcription not found.",
      });
    });

    it("returns 403 when user is not admin", async () => {
      const video = makeVideo("video-id", adminAuth.user.id);
      const transcription = makeTranscription(video.id);
      context.repositories.videosRepository.seed(video);
      context.repositories.transcriptionsRepository.seed(transcription);

      const response = await context.app.inject({
        method: "DELETE",
        url: `/api/v1/videos/${video.id}/transcriptions`,
        headers: authHeaders(auth.token),
      });

      assert.equal(response.statusCode, 403);
      assert.equal(response.json().message, "Forbidden. Admin role required for this operation.");
    });
  });
});
