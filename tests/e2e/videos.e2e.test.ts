import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../../src/app";
import {
  closeTestDatabase,
  prepareTestDatabase,
  resetTestDatabase,
} from "../helpers/database";

const VIDEO_URL = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
const VIDEO_ID = "dQw4w9WgXcQ";

describe("Videos API (E2E)", () => {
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

  it("creates, lists and retrieves a video", async () => {
    const createResponse = await app.inject({
      method: "POST",
      url: "/api/v2/video",
      payload: { url: VIDEO_URL },
    });

    assert.equal(createResponse.statusCode, 201);
    assert.ok(createResponse.headers["content-type"]?.includes("json"));

    const createdVideo = createResponse.json();

    assert.equal(createdVideo.videoUrl, VIDEO_URL);
    assert.equal(createdVideo.videoId, VIDEO_ID);
    assert.equal(createdVideo.createdBy, "mock-id");

    const listResponse = await app.inject({
      method: "GET",
      url: "/api/v2/video",
    });

    assert.equal(listResponse.statusCode, 200);
    assert.equal(listResponse.json().length, 1);
    assert.deepEqual(listResponse.json()[0], createdVideo);

    const getResponse = await app.inject({
      method: "GET",
      url: `/api/v2/video/${createdVideo.id}`,
    });

    assert.equal(getResponse.statusCode, 200);
    assert.deepEqual(getResponse.json(), createdVideo);
  });

  it("returns 404 when a video does not exist", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/v2/video/unknown-id",
    });

    assert.equal(response.statusCode, 404);
    assert.deepEqual(response.json(), { message: "Video not found." });
  });

  it("returns 400 when creating a video with an invalid URL", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/api/v2/video",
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
});
