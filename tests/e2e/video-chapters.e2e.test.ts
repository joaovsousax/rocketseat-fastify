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

async function createTestUserAndToken(app: FastifyInstance) {
  // Sign up the user
  await app.inject({
    method: "POST",
    url: "/api/v2/auth/sign-up",
    payload: {
      firstName: "John",
      lastName: "Doe",
      email: "john.doe@example.com",
      password: "securePassword123",
      confirmPassword: "securePassword123",
    },
  });

  // Sign in to get a proper access token with session
  const signInResponse = await app.inject({
    method: "POST",
    url: "/api/v2/auth/sign-in",
    payload: {
      email: "john.doe@example.com",
      password: "securePassword123",
    },
  });

  const { accessToken, refreshToken } = signInResponse.json();

  // Get user ID from the access token
  const jwt = await import("jsonwebtoken");
  const jwtSecret = process.env.JWT_SECRET ?? "test-jwt-secret-for-unit-tests";
  const decoded = jwt.default.verify(accessToken, jwtSecret) as { sub: string };

  return { token: accessToken, refreshToken, user: { id: decoded.sub } };
}

function authHeaders(token: string) {
  return { authorization: `Bearer ${token}` };
}

describe("Video chapters flow (E2E)", () => {
  let app: FastifyInstance;
  const fake = createFakeChapterGenerator(
    "00:00 Abertura\n05:00 Demonstração",
  );
  let auth: Awaited<ReturnType<typeof createTestUserAndToken>>;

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
    auth = await createTestUserAndToken(app);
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
      headers: authHeaders(auth.token),
    });

    assert.equal(createVideoResponse.statusCode, 201);

    const video = createVideoResponse.json();

    const createChaptersResponse = await app.inject({
      method: "POST",
      url: `/api/v1/videos/${video.id}/chapters`,
      headers: authHeaders(auth.token),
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
      headers: authHeaders(auth.token),
    });

    assert.equal(getResponse.statusCode, 200);
    assert.deepEqual(getResponse.json(), chapters);

    const deleteResponse = await app.inject({
      method: "DELETE",
      url: `/api/v1/videos/${video.id}/chapters`,
      headers: authHeaders(auth.token),
    });

    assert.equal(deleteResponse.statusCode, 204);

    const getAfterDeleteResponse = await app.inject({
      method: "GET",
      url: `/api/v1/videos/${video.id}/chapters`,
      headers: authHeaders(auth.token),
    });

    assert.equal(getAfterDeleteResponse.statusCode, 404);
    assert.deepEqual(getAfterDeleteResponse.json(), {
      message: "Chapters not found.",
    });
  });
});
