import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import type { FastifyInstance } from "fastify";
import jwt from "jsonwebtoken";
import { buildApp } from "../../src/app";
import { User } from "@features/users/domain/user";
import { hashPassword } from "@shared/utils/password";
import {
  closeTestDatabase,
  prepareTestDatabase,
  resetTestDatabase,
} from "../helpers/database";
import { createFakeTranscriber } from "../helpers/transcriber";

const VIDEO_URL = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";

async function createTestUserAndToken(app: FastifyInstance) {
  const user = User.create({
    firstName: "John",
    lastName: "Doe",
    email: "john.doe@example.com",
    password: await hashPassword("securePassword123"),
  });

  await app.inject({
    method: "POST",
    url: "/api/v2/auth/sign-up",
    payload: {
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      password: "securePassword123",
      confirmPassword: "securePassword123",
    },
  });

  const jwtSecret = process.env.JWT_SECRET ?? "test-jwt-secret-for-unit-tests";

  const token = jwt.sign(
    {
      sub: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
    },
    jwtSecret,
    { expiresIn: "7d" },
  );

  return { token, user };
}

function authHeaders(token: string) {
  return { authorization: `Bearer ${token}` };
}

describe("Video transcriptions flow (E2E)", () => {
  let app: FastifyInstance;
  const fake = createFakeTranscriber("Transcrição completa do vídeo.");
  let auth: Awaited<ReturnType<typeof createTestUserAndToken>>;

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
    auth = await createTestUserAndToken(app);
  });

  after(async () => {
    await app.close();
    await closeTestDatabase();
  });

  it("creates a video, generates its transcription, reads and deletes it", async () => {
    const createVideoResponse = await app.inject({
      method: "POST",
      url: "/api/v2/video",
      payload: { url: VIDEO_URL },
      headers: authHeaders(auth.token),
    });

    assert.equal(createVideoResponse.statusCode, 201);

    const video = createVideoResponse.json();

    const createTranscriptionResponse = await app.inject({
      method: "POST",
      url: `/api/v1/videos/${video.id}/transcriptions`,
      headers: authHeaders(auth.token),
    });

    assert.equal(createTranscriptionResponse.statusCode, 201);
    assert.deepEqual(fake.calls, [VIDEO_URL]);

    const transcription = createTranscriptionResponse.json();

    assert.equal(transcription.videoId, video.id);
    assert.equal(transcription.content, "Transcrição completa do vídeo.");

    const getResponse = await app.inject({
      method: "GET",
      url: `/api/v1/videos/${video.id}/transcriptions`,
      headers: authHeaders(auth.token),
    });

    assert.equal(getResponse.statusCode, 200);
    assert.deepEqual(getResponse.json(), transcription);

    const deleteResponse = await app.inject({
      method: "DELETE",
      url: `/api/v1/videos/${video.id}/transcriptions`,
      headers: authHeaders(auth.token),
    });

    assert.equal(deleteResponse.statusCode, 204);

    const getAfterDeleteResponse = await app.inject({
      method: "GET",
      url: `/api/v1/videos/${video.id}/transcriptions`,
      headers: authHeaders(auth.token),
    });

    assert.equal(getAfterDeleteResponse.statusCode, 404);
    assert.deepEqual(getAfterDeleteResponse.json(), {
      message: "Transcription not found.",
    });
  });
});
