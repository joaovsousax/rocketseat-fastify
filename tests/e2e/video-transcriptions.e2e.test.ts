import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../../src/app";
import {
  closeTestDatabase,
  prepareTestDatabase,
  resetTestDatabase,
} from "../helpers/database";
import { createFakeTranscriber } from "../helpers/transcriber";

const VIDEO_URL = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";

describe("Video transcriptions flow (E2E)", () => {
  let app: FastifyInstance;
  const fake = createFakeTranscriber("Transcrição completa do vídeo.");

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

  it("creates a video, generates its transcription, reads and deletes it", async () => {
    const createVideoResponse = await app.inject({
      method: "POST",
      url: "/api/v1/video",
      payload: { url: VIDEO_URL },
    });

    assert.equal(createVideoResponse.statusCode, 201);

    const video = createVideoResponse.json();

    const createTranscriptionResponse = await app.inject({
      method: "POST",
      url: `/api/v1/videos/${video.id}/transcriptions`,
    });

    assert.equal(createTranscriptionResponse.statusCode, 201);
    assert.deepEqual(fake.calls, [VIDEO_URL]);

    const transcription = createTranscriptionResponse.json();

    assert.equal(transcription.videoId, video.id);
    assert.equal(transcription.content, "Transcrição completa do vídeo.");

    const getResponse = await app.inject({
      method: "GET",
      url: `/api/v1/videos/${video.id}/transcriptions`,
    });

    assert.equal(getResponse.statusCode, 200);
    assert.deepEqual(getResponse.json(), transcription);

    const deleteResponse = await app.inject({
      method: "DELETE",
      url: `/api/v1/videos/${video.id}/transcriptions`,
    });

    assert.equal(deleteResponse.statusCode, 204);

    const getAfterDeleteResponse = await app.inject({
      method: "GET",
      url: `/api/v1/videos/${video.id}/transcriptions`,
    });

    assert.equal(getAfterDeleteResponse.statusCode, 404);
    assert.deepEqual(getAfterDeleteResponse.json(), {
      message: "Transcription not found.",
    });
  });
});
