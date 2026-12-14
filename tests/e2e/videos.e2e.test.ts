import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../../src/app";
import {
  closeTestDatabase,
  prepareTestDatabase,
  resetTestDatabase,
  createAdminUser,
} from "../helpers/database";

const VIDEO_URL = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
const VIDEO_ID = "dQw4w9WgXcQ";

async function createTestUserAndToken(app: FastifyInstance, email: string, password: string) {
  // Sign up the user
  await app.inject({
    method: "POST",
    url: "/api/v2/auth/sign-up",
    payload: {
      firstName: "John",
      lastName: "Doe",
      email,
      password,
      confirmPassword: password,
    },
  });

  // Sign in to get a proper access token with session
  const signInResponse = await app.inject({
    method: "POST",
    url: "/api/v2/auth/sign-in",
    payload: {
      email,
      password,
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

describe("Videos API (E2E)", () => {
  let app: FastifyInstance;
  let auth: Awaited<ReturnType<typeof createTestUserAndToken>>;
  let adminAuth: Awaited<ReturnType<typeof createTestUserAndToken>>;

  before(async () => {
    await prepareTestDatabase();

    app = await buildApp({ logger: false, registerDocs: false });
    await app.ready();
  });

  beforeEach(async () => {
    await resetTestDatabase();
    // Create admin user directly in database
    const adminUser = await createAdminUser({ email: "admin@example.com" });
    adminAuth = await createTestUserAndToken(app, adminUser.email, "securePassword123");
    // Create regular user
    auth = await createTestUserAndToken(app, "user@example.com", "securePassword123");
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
      headers: authHeaders(adminAuth.token),
    });

    assert.equal(createResponse.statusCode, 201);
    assert.ok(createResponse.headers["content-type"]?.includes("json"));

    const createdVideo = createResponse.json();

    assert.equal(createdVideo.videoUrl, VIDEO_URL);
    assert.equal(createdVideo.videoId, VIDEO_ID);
    assert.equal(createdVideo.createdBy, adminAuth.user.id);

    const listResponse = await app.inject({
      method: "GET",
      url: "/api/v2/video",
      headers: authHeaders(auth.token), // regular user can list
    });

    assert.equal(listResponse.statusCode, 200);
    assert.equal(listResponse.json().length, 1);
    assert.deepEqual(listResponse.json()[0], createdVideo);

    const getResponse = await app.inject({
      method: "GET",
      url: `/api/v2/video/${createdVideo.id}`,
      headers: authHeaders(auth.token), // regular user can get
    });

    assert.equal(getResponse.statusCode, 200);
    assert.deepEqual(getResponse.json(), createdVideo);
  });

  it("returns 404 when a video does not exist", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/v2/video/unknown-id",
      headers: authHeaders(auth.token),
    });

    assert.equal(response.statusCode, 404);
    assert.deepEqual(response.json(), { message: "Video not found." });
  });

  it("returns 400 when creating a video with an invalid URL", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/api/v2/video",
      payload: { url: "not-a-url" },
      headers: authHeaders(adminAuth.token),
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

  it("returns 403 when non-admin user tries to create a video", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/api/v2/video",
      payload: { url: VIDEO_URL },
      headers: authHeaders(auth.token),
    });

    assert.equal(response.statusCode, 403);
    assert.equal(response.json().message, "Forbidden. Admin role required for this operation.");
  });
});
