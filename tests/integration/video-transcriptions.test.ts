import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../../src/app";
import { DrizzleTranscriptionsRepository } from "@features/transcriptions/infra/storage/drizzle-repository";
import { db } from "@shared/db/index";
import {
  closeTestDatabase,
  insertVideo,
  insertVideoTranscription,
  prepareTestDatabase,
  resetTestDatabase,
} from "../helpers/database";
import { createFakeTranscriber } from "../helpers/transcriber";

const VIDEO_URL = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";

describe("Video transcriptions API (integration)", () => {
  let app: FastifyInstance;
  const fake = createFakeTranscriber();
  const transcriptionsRepository = new DrizzleTranscriptionsRepository(db);

  before(async () => {
    await prepareTestDatabase();

    app = await buildApp({
      logger: false,
      registerDocs: false,
      transcriber: fake.transcriber,
    });
    await app.ready();
  });

  beforeEach(async () => {
    await resetTestDatabase();
    fake.calls.length = 0;
  });

  after(async () => {
    await app.close();
    await closeTestDatabase();
  });

  describe("POST /api/v1/videos/:id/transcriptions", () => {
    it("generates and stores a transcription for the video URL", async () => {
      const video = await insertVideo({ videoUrl: VIDEO_URL });

      const response = await app.inject({
        method: "POST",
        url: `/api/v1/videos/${video.id}/transcriptions`,
      });

      assert.equal(response.statusCode, 201);
      assert.deepEqual(fake.calls, [VIDEO_URL]);

      const body = response.json();

      assert.equal(body.videoId, video.id);
      assert.equal(body.content, "Transcrição de teste em pt-BR.");
      assert.ok(body.id);
      assert.ok(body.createdAt);
      assert.ok(body.updatedAt);

      const persisted = await transcriptionsRepository.getTranscriptionByVideoId(video.id);

      assert.equal(persisted?.content, body.content);
    });

    it("returns 404 when the video does not exist", async () => {
      const response = await app.inject({
        method: "POST",
        url: "/api/v1/videos/missing-video/transcriptions",
      });

      assert.equal(response.statusCode, 404);
      assert.deepEqual(response.json(), { message: "Video not found." });
      assert.deepEqual(fake.calls, []);
    });

    it("returns 409 when the video already has an active transcription", async () => {
      const video = await insertVideo();
      await insertVideoTranscription(video.id);

      const response = await app.inject({
        method: "POST",
        url: `/api/v1/videos/${video.id}/transcriptions`,
      });

      assert.equal(response.statusCode, 409);
      assert.deepEqual(response.json(), {
        message: "Video already has a transcription.",
      });
      assert.deepEqual(fake.calls, []);
    });

    it("allows a new transcription after the previous one was deleted", async () => {
      const video = await insertVideo();
      await insertVideoTranscription(video.id, { deletedAt: new Date() });

      const response = await app.inject({
        method: "POST",
        url: `/api/v1/videos/${video.id}/transcriptions`,
      });

      assert.equal(response.statusCode, 201);
      assert.equal(fake.calls.length, 1);
    });
  });

  describe("GET /api/v1/videos/:id/transcriptions", () => {
    it("returns the active transcription", async () => {
      const video = await insertVideo();
      await insertVideoTranscription(video.id, { content: "Transcrição salva." });

      const response = await app.inject({
        method: "GET",
        url: `/api/v1/videos/${video.id}/transcriptions`,
      });

      assert.equal(response.statusCode, 200);
      assert.equal(response.json().content, "Transcrição salva.");
      assert.equal(response.json().videoId, video.id);
    });

    it("returns 404 when the video does not exist", async () => {
      const response = await app.inject({
        method: "GET",
        url: "/api/v1/videos/missing-video/transcriptions",
      });

      assert.equal(response.statusCode, 404);
      assert.deepEqual(response.json(), { message: "Video not found." });
    });

    it("returns 404 when the video has no active transcription", async () => {
      const video = await insertVideo();

      const response = await app.inject({
        method: "GET",
        url: `/api/v1/videos/${video.id}/transcriptions`,
      });

      assert.equal(response.statusCode, 404);
      assert.deepEqual(response.json(), {
        message: "Transcription not found.",
      });
    });
  });

  describe("DELETE /api/v1/videos/:id/transcriptions", () => {
    it("soft deletes the transcription and allows generating another one", async () => {
      const video = await insertVideo();
      const transcription = await insertVideoTranscription(video.id);

      const deleteResponse = await app.inject({
        method: "DELETE",
        url: `/api/v1/videos/${video.id}/transcriptions`,
      });

      assert.equal(deleteResponse.statusCode, 204);
      assert.equal(deleteResponse.body, "");

      const getResponse = await app.inject({
        method: "GET",
        url: `/api/v1/videos/${video.id}/transcriptions`,
      });

      assert.equal(getResponse.statusCode, 404);

      const recreatedResponse = await app.inject({
        method: "POST",
        url: `/api/v1/videos/${video.id}/transcriptions`,
      });

      assert.equal(recreatedResponse.statusCode, 201);
      assert.notEqual(recreatedResponse.json().id, transcription.id);
    });

    it("returns 404 when the video does not exist", async () => {
      const response = await app.inject({
        method: "DELETE",
        url: "/api/v1/videos/missing-video/transcriptions",
      });

      assert.equal(response.statusCode, 404);
      assert.deepEqual(response.json(), { message: "Video not found." });
    });

    it("returns 404 when there is no active transcription", async () => {
      const video = await insertVideo();

      const response = await app.inject({
        method: "DELETE",
        url: `/api/v1/videos/${video.id}/transcriptions`,
      });

      assert.equal(response.statusCode, 404);
      assert.deepEqual(response.json(), {
        message: "Transcription not found.",
      });
    });
  });
});
