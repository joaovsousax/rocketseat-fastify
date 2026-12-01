import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../../src/app";
import {
  closeTestDatabase,
  insertVideo,
  prepareTestDatabase,
  resetTestDatabase,
} from "../helpers/database";

const VIDEO_URL = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
const VIDEO_ID = "dQw4w9WgXcQ";

const OLDER = new Date("2024-01-01T00:00:00.000Z");
const NEWER = new Date("2024-02-01T00:00:00.000Z");

describe("Videos API (integration)", () => {
  let app: FastifyInstance;

  before(async () => {
    await prepareTestDatabase();

    app = await buildApp({ logger: false, registerDocs: false });
    await app.ready();
  });

  beforeEach(async () => {
    await resetTestDatabase();
  });

  after(async () => {
    await app.close();
    await closeTestDatabase();
  });

  describe("POST /api/v1/video", () => {
    it("creates a video and returns the legacy contract", async () => {
      const response = await app.inject({
        method: "POST",
        url: "/api/v1/video",
        payload: { url: VIDEO_URL },
      });

      assert.equal(response.statusCode, 201);

      const body = response.json();

      assert.equal(body.createdBy, "mock-id");
      assert.equal(body.youtubeUrl, VIDEO_URL);
      assert.equal(body.youtubeId, VIDEO_ID);
      assert.equal(Object.hasOwn(body, "videoUrl"), false);
      assert.equal(Object.hasOwn(body, "videoId"), false);
      assert.ok(!Number.isNaN(Date.parse(body.createdAt)));

      const v2Response = await app.inject({
        method: "GET",
        url: "/api/v2/video",
      });

      assert.equal(v2Response.statusCode, 200);
      assert.equal(v2Response.json()[0].id, body.id);
      assert.equal(v2Response.json()[0].videoUrl, VIDEO_URL);
    });

    it("returns 400 when the URL is invalid", async () => {
      const response = await app.inject({
        method: "POST",
        url: "/api/v1/video",
        payload: { url: "not-a-url" },
      });

      assert.equal(response.statusCode, 400);

      const body = response.json();

      assert.equal(body.message, "Validation error.");
      assert.ok(
        body.errors.some(
          (error: { field: string }) => error.field === "url",
        ),
      );
    });

    it("returns 400 when the URL is missing", async () => {
      const response = await app.inject({
        method: "POST",
        url: "/api/v1/video",
        payload: {},
      });

      assert.equal(response.statusCode, 400);
      assert.equal(response.json().message, "Validation error.");
    });
  });

  describe("POST /api/v2/video", () => {
    it("creates a video and returns the v2 contract", async () => {
      const response = await app.inject({
        method: "POST",
        url: "/api/v2/video",
        payload: { url: VIDEO_URL },
      });

      assert.equal(response.statusCode, 201);

      const body = response.json();

      assert.equal(body.createdBy, "mock-id");
      assert.equal(body.videoUrl, VIDEO_URL);
      assert.equal(body.videoId, VIDEO_ID);
      assert.equal(Object.hasOwn(body, "youtubeUrl"), false);
      assert.equal(Object.hasOwn(body, "youtubeId"), false);
      assert.ok(!Number.isNaN(Date.parse(body.createdAt)));

      const legacyResponse = await app.inject({
        method: "GET",
        url: "/api/v1/video",
      });

      assert.equal(legacyResponse.statusCode, 200);
      assert.equal(legacyResponse.json()[0].id, body.id);
      assert.equal(legacyResponse.json()[0].youtubeUrl, VIDEO_URL);
    });

    it("returns 400 when the URL is invalid", async () => {
      const response = await app.inject({
        method: "POST",
        url: "/api/v2/video",
        payload: { url: "not-a-url" },
      });

      assert.equal(response.statusCode, 400);
      assert.equal(response.json().message, "Validation error.");
    });
  });

  describe("GET /api/v1/video", () => {
    it("returns an empty list when there are no videos", async () => {
      const response = await app.inject({
        method: "GET",
        url: "/api/v1/video",
      });

      assert.equal(response.statusCode, 200);
      assert.deepEqual(response.json(), []);
    });

    it("returns videos ordered by creation date using the legacy contract", async () => {
      await insertVideo({ id: "older", createdAt: OLDER, updatedAt: OLDER });
      await insertVideo({ id: "newer", createdAt: NEWER, updatedAt: NEWER });

      const response = await app.inject({
        method: "GET",
        url: "/api/v1/video",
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
        "youtubeId",
        "youtubeUrl",
      ]);
    });
  });

  describe("GET /api/v2/video", () => {
    it("returns an empty list when there are no videos", async () => {
      const response = await app.inject({
        method: "GET",
        url: "/api/v2/video",
      });

      assert.equal(response.statusCode, 200);
      assert.deepEqual(response.json(), []);
    });

    it("returns videos ordered by creation date using the v2 contract", async () => {
      await insertVideo({ id: "older", createdAt: OLDER, updatedAt: OLDER });
      await insertVideo({ id: "newer", createdAt: NEWER, updatedAt: NEWER });

      const response = await app.inject({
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

  describe("GET /api/v1/video/:id", () => {
    it("returns the video using the legacy contract", async () => {
      const video = await insertVideo({ id: "video-1" });

      const response = await app.inject({
        method: "GET",
        url: "/api/v1/video/video-1",
      });

      assert.equal(response.statusCode, 200);

      const body = response.json();

      assert.equal(body.id, video.id);
      assert.equal(body.youtubeUrl, video.youtubeUrl);
      assert.equal(body.youtubeId, video.youtubeId);
      assert.equal(Object.hasOwn(body, "videoUrl"), false);
      assert.equal(Object.hasOwn(body, "videoId"), false);
    });

    it("returns 404 when the video does not exist", async () => {
      const response = await app.inject({
        method: "GET",
        url: "/api/v1/video/unknown-id",
      });

      assert.equal(response.statusCode, 404);
      assert.deepEqual(response.json(), { message: "Video not found." });
    });
  });

  describe("GET /api/v2/video/:id", () => {
    it("returns the video using the v2 contract", async () => {
      const video = await insertVideo({ id: "video-2" });

      const response = await app.inject({
        method: "GET",
        url: "/api/v2/video/video-2",
      });

      assert.equal(response.statusCode, 200);

      const body = response.json();

      assert.equal(body.id, video.id);
      assert.equal(body.videoUrl, video.videoUrl);
      assert.equal(body.videoId, video.videoId);
      assert.equal(Object.hasOwn(body, "youtubeUrl"), false);
      assert.equal(Object.hasOwn(body, "youtubeId"), false);
    });

    it("returns 404 when the video does not exist", async () => {
      const response = await app.inject({
        method: "GET",
        url: "/api/v2/video/unknown-id",
      });

      assert.equal(response.statusCode, 404);
      assert.deepEqual(response.json(), { message: "Video not found." });
    });
  });
});
