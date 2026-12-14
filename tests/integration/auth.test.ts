import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { User } from "@features/users/domain/user";
import { hashPassword } from "@shared/utils/password";
import { buildInMemoryApp } from "../helpers/app";

const TEST_USER = {
  firstName: "John",
  lastName: "Doe",
  email: "john.doe@example.com",
  password: "securePassword123",
};

async function createTestUser(repositories: Awaited<ReturnType<typeof buildInMemoryApp>>["repositories"]) {
  const passwordHash = await hashPassword(TEST_USER.password);
  const user = User.create({
    firstName: TEST_USER.firstName,
    lastName: TEST_USER.lastName,
    email: TEST_USER.email,
    password: passwordHash,
  });
  repositories.usersRepository.seed(user);
  return user;
}

describe("Auth API (integration)", () => {
  let context: Awaited<ReturnType<typeof buildInMemoryApp>>;

  beforeEach(async () => {
    context = await buildInMemoryApp();
  });

  afterEach(async () => {
    await context.app.close();
  });

  describe("POST /api/v2/auth/sign-up", () => {
    it("creates a new user and returns the user data", async () => {
      const response = await context.app.inject({
        method: "POST",
        url: "/api/v2/auth/sign-up",
        payload: {
          firstName: TEST_USER.firstName,
          lastName: TEST_USER.lastName,
          email: TEST_USER.email,
          password: TEST_USER.password,
          confirmPassword: TEST_USER.password,
        },
      });

      assert.equal(response.statusCode, 201);

      const body = response.json();

      assert.equal(body.firstName, TEST_USER.firstName);
      assert.equal(body.lastName, TEST_USER.lastName);
      assert.equal(body.email, TEST_USER.email);
      assert.ok(!Number.isNaN(Date.parse(body.createdAt)));
      assert.ok(!Number.isNaN(Date.parse(body.updatedAt)));
      assert.equal(body.active, true);
      assert.ok(typeof body.id === "string" && body.id.length > 0);
      assert.equal(context.repositories.usersRepository.size, 1);
    });

    it("returns 400 when passwords do not match", async () => {
      const response = await context.app.inject({
        method: "POST",
        url: "/api/v2/auth/sign-up",
        payload: {
          firstName: TEST_USER.firstName,
          lastName: TEST_USER.lastName,
          email: TEST_USER.email,
          password: TEST_USER.password,
          confirmPassword: "differentPassword",
        },
      });

      assert.equal(response.statusCode, 400);
      assert.equal(response.json().message, "Validation error.");
      assert.deepEqual(response.json().errors, [
        {
          field: "confirmPassword",
          message: "Passwords do not match.",
        },
      ]);
      assert.equal(context.repositories.usersRepository.size, 0);
    });

    it("returns 409 when email is already registered", async () => {
      await createTestUser(context.repositories);

      const response = await context.app.inject({
        method: "POST",
        url: "/api/v2/auth/sign-up",
        payload: {
          firstName: TEST_USER.firstName,
          lastName: TEST_USER.lastName,
          email: TEST_USER.email,
          password: TEST_USER.password,
          confirmPassword: TEST_USER.password,
        },
      });

      assert.equal(response.statusCode, 409);
      assert.deepEqual(response.json(), { message: "Email already registered." });
      assert.equal(context.repositories.usersRepository.size, 1);
    });

    it("returns 400 when required fields are missing", async () => {
      const response = await context.app.inject({
        method: "POST",
        url: "/api/v2/auth/sign-up",
        payload: {
          email: TEST_USER.email,
        },
      });

      assert.equal(response.statusCode, 400);
      assert.equal(response.json().message, "Validation error.");
      assert.ok(response.json().errors.length > 0);
    });
  });

  describe("POST /api/v2/auth/sign-in", () => {
    it("authenticates a user with valid credentials and returns a JWT", async () => {
      await createTestUser(context.repositories);

      const response = await context.app.inject({
        method: "POST",
        url: "/api/v2/auth/sign-in",
        payload: {
          email: TEST_USER.email,
          password: TEST_USER.password,
        },
      });

      assert.equal(response.statusCode, 200);

      const body = response.json();

      assert.ok(typeof body.token === "string" && body.token.length > 0);
      // Verify the token has 3 parts (header.payload.signature)
      assert.equal(body.token.split(".").length, 3);
    });

    it("returns 401 when email does not exist", async () => {
      const response = await context.app.inject({
        method: "POST",
        url: "/api/v2/auth/sign-in",
        payload: {
          email: "nonexistent@example.com",
          password: TEST_USER.password,
        },
      });

      assert.equal(response.statusCode, 401);
      assert.deepEqual(response.json(), { message: "Invalid email or password." });
    });

    it("returns 401 when password is incorrect", async () => {
      await createTestUser(context.repositories);

      const response = await context.app.inject({
        method: "POST",
        url: "/api/v2/auth/sign-in",
        payload: {
          email: TEST_USER.email,
          password: "wrongPassword",
        },
      });

      assert.equal(response.statusCode, 401);
      assert.deepEqual(response.json(), { message: "Invalid email or password." });
    });

    it("returns 400 when required fields are missing", async () => {
      const response = await context.app.inject({
        method: "POST",
        url: "/api/v2/auth/sign-in",
        payload: {
          email: TEST_USER.email,
        },
      });

      assert.equal(response.statusCode, 400);
      assert.equal(response.json().message, "Validation error.");
      assert.ok(response.json().errors.length > 0);
    });

    it("returns 400 when email format is invalid", async () => {
      const response = await context.app.inject({
        method: "POST",
        url: "/api/v2/auth/sign-in",
        payload: {
          email: "not-an-email",
          password: TEST_USER.password,
        },
      });

      assert.equal(response.statusCode, 400);
      assert.equal(response.json().message, "Validation error.");
      assert.ok(response.json().errors.some((e: { field: string }) => e.field === "email"));
    });
  });
});