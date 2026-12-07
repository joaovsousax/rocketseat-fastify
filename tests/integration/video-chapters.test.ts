import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../../src/app";
import { DrizzleChaptersRepository } from "@features/chapters/infra/storage/drizzle-repository";
import { db } from "@shared/db/index";
import {
  closeTestDatabase,
  insertVideo,
  insertVideoChapters,
  prepareTestDatabase,
  resetTestDatabase,
} from "../helpers/database";
import { createFakeChapterGenerator } from "../helpers/chapter-generator";

const VIDEO_URL = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";

describe("Video chapters API (integration)", () => {
  let app: FastifyInstance;
  const fake = createFakeChapterGenerator();
  const chaptersRepository = new DrizzleChaptersRepository(db);

  before(async () => {
    await prepareTestDatabase();

    app = await buildApp({
      logger: false,
      registerDocs: false,
      chapterGenerator: fake.chapterGenerator,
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

  describe("POST /api/v1/videos/:id/chapters", () => {
    it("generates and stores chapters for the video URL", async () => {
      const video = await insertVideo({ videoUrl: VIDEO_URL });

      const response = await app.inject({
        method: "POST",
        url: `/api/v1/videos/${video.id}/chapters`,
      });

      assert.equal(response.statusCode, 201);
      assert.deepEqual(fake.calls, [VIDEO_URL]);

      const body = response.json();

      assert.equal(body.videoId, video.id);
      assert.equal(
        body.content,
        "00:00 Introdução\n02:00 Conteúdo principal",
      );
      assert.ok(body.id);
      assert.ok(body.createdAt);
      assert.ok(body.updatedAt);

      const persisted = await chaptersRepository.getChaptersByVideoId(video.id);

      assert.equal(persisted?.content, body.content);
    });

    it("returns 404 when the video does not exist", async () => {
      const response = await app.inject({
        method: "POST",
        url: "/api/v1/videos/missing-video/chapters",
      });

      assert.equal(response.statusCode, 404);
      assert.deepEqual(response.json(), { message: "Video not found." });
      assert.deepEqual(fake.calls, []);
    });

    it("returns 409 when the video already has active chapters", async () => {
      const video = await insertVideo();
      await insertVideoChapters(video.id);

      const response = await app.inject({
        method: "POST",
        url: `/api/v1/videos/${video.id}/chapters`,
      });

      assert.equal(response.statusCode, 409);
      assert.deepEqual(response.json(), {
        message: "Video already has chapters.",
      });
      assert.deepEqual(fake.calls, []);
    });

    it("allows new chapters after the previous ones were deleted", async () => {
      const video = await insertVideo();
      await insertVideoChapters(video.id, { deletedAt: new Date() });

      const response = await app.inject({
        method: "POST",
        url: `/api/v1/videos/${video.id}/chapters`,
      });

      assert.equal(response.statusCode, 201);
      assert.equal(fake.calls.length, 1);
    });
  });

  describe("GET /api/v1/videos/:id/chapters", () => {
    it("returns the active chapters", async () => {
      const video = await insertVideo();
      await insertVideoChapters(video.id, {
        content: "00:00 Capítulo salvo",
      });

      const response = await app.inject({
        method: "GET",
        url: `/api/v1/videos/${video.id}/chapters`,
      });

      assert.equal(response.statusCode, 200);
      assert.equal(response.json().content, "00:00 Capítulo salvo");
      assert.equal(response.json().videoId, video.id);
    });

    it("returns 404 when the video does not exist", async () => {
      const response = await app.inject({
        method: "GET",
        url: "/api/v1/videos/missing-video/chapters",
      });

      assert.equal(response.statusCode, 404);
      assert.deepEqual(response.json(), { message: "Video not found." });
    });

    it("returns 404 when the video has no active chapters", async () => {
      const video = await insertVideo();

      const response = await app.inject({
        method: "GET",
        url: `/api/v1/videos/${video.id}/chapters`,
      });

      assert.equal(response.statusCode, 404);
      assert.deepEqual(response.json(), { message: "Chapters not found." });
    });
  });

  describe("DELETE /api/v1/videos/:id/chapters", () => {
    it("soft deletes the chapters and allows generating new ones", async () => {
      const video = await insertVideo();
      const chapters = await insertVideoChapters(video.id);

      const deleteResponse = await app.inject({
        method: "DELETE",
        url: `/api/v1/videos/${video.id}/chapters`,
      });

      assert.equal(deleteResponse.statusCode, 204);
      assert.equal(deleteResponse.body, "");

      const getResponse = await app.inject({
        method: "GET",
        url: `/api/v1/videos/${video.id}/chapters`,
      });

      assert.equal(getResponse.statusCode, 404);

      const recreatedResponse = await app.inject({
        method: "POST",
        url: `/api/v1/videos/${video.id}/chapters`,
      });

      assert.equal(recreatedResponse.statusCode, 201);
      assert.notEqual(recreatedResponse.json().id, chapters.id);
    });

    it("returns 404 when the video does not exist", async () => {
      const response = await app.inject({
        method: "DELETE",
        url: "/api/v1/videos/missing-video/chapters",
      });

      assert.equal(response.statusCode, 404);
      assert.deepEqual(response.json(), { message: "Video not found." });
    });

    it("returns 404 when there are no active chapters", async () => {
      const video = await insertVideo();

      const response = await app.inject({
        method: "DELETE",
        url: `/api/v1/videos/${video.id}/chapters`,
      });

      assert.equal(response.statusCode, 404);
      assert.deepEqual(response.json(), { message: "Chapters not found." });
    });
  });
});
