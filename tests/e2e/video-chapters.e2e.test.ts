import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../../src/app";
import {
  closeTestDatabase,
  prepareTestDatabase,
  resetTestDatabase,
} from "../helpers/database";
import { createFakeChapterGenerator } from "../helpers/chapter-generator";

const VIDEO_URL = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";

describe("Video chapters flow (E2E)", () => {
  let app: FastifyInstance;
  const fake = createFakeChapterGenerator(
    "00:00 Abertura\n05:00 Demonstração",
  );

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

  it("creates a video, generates its chapters, lists and deletes them", async () => {
    const createVideoResponse = await app.inject({
      method: "POST",
      url: "/api/v2/video",
      payload: { url: VIDEO_URL },
    });

    assert.equal(createVideoResponse.statusCode, 201);

    const video = createVideoResponse.json();

    const createChaptersResponse = await app.inject({
      method: "POST",
      url: `/api/v1/videos/${video.id}/chapters`,
    });

    assert.equal(createChaptersResponse.statusCode, 201);
    assert.deepEqual(fake.calls, [VIDEO_URL]);

    const chapters = createChaptersResponse.json();

    assert.equal(chapters.videoId, video.id);
    assert.equal(
      chapters.content,
      "00:00 Abertura\n05:00 Demonstração",
    );

    const getResponse = await app.inject({
      method: "GET",
      url: `/api/v1/videos/${video.id}/chapters`,
    });

    assert.equal(getResponse.statusCode, 200);
    assert.deepEqual(getResponse.json(), chapters);

    const deleteResponse = await app.inject({
      method: "DELETE",
      url: `/api/v1/videos/${video.id}/chapters`,
    });

    assert.equal(deleteResponse.statusCode, 204);

    const getAfterDeleteResponse = await app.inject({
      method: "GET",
      url: `/api/v1/videos/${video.id}/chapters`,
    });

    assert.equal(getAfterDeleteResponse.statusCode, 404);
    assert.deepEqual(getAfterDeleteResponse.json(), {
      message: "Chapters not found.",
    });
  });
});
