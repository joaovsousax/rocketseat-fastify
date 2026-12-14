import assert from "node:assert/strict";
import { describe, it, before } from "node:test";
import { EntityAlreadyExistsError } from "@shared/exceptions";
import { InMemoryUsersRepository } from "../../../../tests/helpers/in-memory-repositories";
import { User } from "../../users/domain/user";
import { hashPassword } from "@shared/utils/password";
import { SignUpUseCase } from "./sign-up-use-case";
import { SignInUseCase } from "./sign-in-use-case";

before(() => {
  process.env.JWT_SECRET = "test-jwt-secret-for-unit-tests";
});

const TEST_USER = {
  firstName: "John",
  lastName: "Doe",
  email: "john.doe@example.com",
  password: "securePassword123",
};

async function createTestUser(
  usersRepository: InMemoryUsersRepository,
  overrides: Partial<typeof TEST_USER> = {},
) {
  const userData = { ...TEST_USER, ...overrides };
  const passwordHash = await hashPassword(userData.password);
  const user = User.create({
    firstName: userData.firstName,
    lastName: userData.lastName,
    email: userData.email,
    password: passwordHash,
  });
  usersRepository.seed(user);
  return user;
}

describe("SignUpUseCase", () => {
  it("creates a new user and returns the user data", async () => {
    const usersRepository = new InMemoryUsersRepository();
    const useCase = new SignUpUseCase({ usersRepository });

    const output = await useCase.execute({
      firstName: TEST_USER.firstName,
      lastName: TEST_USER.lastName,
      email: TEST_USER.email,
      password: TEST_USER.password,
    });

    assert.equal(output.firstName, TEST_USER.firstName);
    assert.equal(output.lastName, TEST_USER.lastName);
    assert.equal(output.email, TEST_USER.email);
    assert.ok(output.id);
    assert.ok(output.createdAt);
    assert.ok(output.updatedAt);
    assert.equal(output.active, true);

    const persisted = await usersRepository.findByEmail(TEST_USER.email);
    assert.ok(persisted);
    assert.equal(usersRepository.size, 1);
  });

  it("throws EntityAlreadyExistsError when email is already registered", async () => {
    const usersRepository = new InMemoryUsersRepository();
    await createTestUser(usersRepository);
    const useCase = new SignUpUseCase({ usersRepository });

    await assert.rejects(
      () =>
        useCase.execute({
          firstName: TEST_USER.firstName,
          lastName: TEST_USER.lastName,
          email: TEST_USER.email,
          password: TEST_USER.password,
        }),
      (error: unknown) => {
        assert.ok(error instanceof EntityAlreadyExistsError);
        assert.equal(error.message, "Email already registered.");
        return true;
      },
    );
  });

  it("hashes the password before storing", async () => {
    const usersRepository = new InMemoryUsersRepository();
    const useCase = new SignUpUseCase({ usersRepository });

    await useCase.execute({
      firstName: TEST_USER.firstName,
      lastName: TEST_USER.lastName,
      email: TEST_USER.email,
      password: TEST_USER.password,
    });

    const persisted = await usersRepository.findByEmail(TEST_USER.email);
    assert.ok(persisted);
    assert.notEqual(persisted.password, TEST_USER.password);
    assert.ok(persisted.password.startsWith("$argon2"));
  });
});

describe("SignInUseCase", () => {
  it("returns a JWT token when credentials are valid", async () => {
    const usersRepository = new InMemoryUsersRepository();
    await createTestUser(usersRepository);
    const useCase = new SignInUseCase({ usersRepository });

    const output = await useCase.execute({
      email: TEST_USER.email,
      password: TEST_USER.password,
    });

    assert.ok(typeof output.token === "string");
    assert.ok(output.token.length > 0);
    // JWT has 3 parts separated by dots
    assert.equal(output.token.split(".").length, 3);
  });

  it("throws error when email does not exist", async () => {
    const usersRepository = new InMemoryUsersRepository();
    const useCase = new SignInUseCase({ usersRepository });

    await assert.rejects(
      () =>
        useCase.execute({
          email: "nonexistent@example.com",
          password: TEST_USER.password,
        }),
      (error: unknown) => {
        assert.ok(error instanceof Error);
        assert.equal(error.message, "Invalid email or password.");
        return true;
      },
    );
  });

  it("throws error when password is incorrect", async () => {
    const usersRepository = new InMemoryUsersRepository();
    await createTestUser(usersRepository);
    const useCase = new SignInUseCase({ usersRepository });

    await assert.rejects(
      () =>
        useCase.execute({
          email: TEST_USER.email,
          password: "wrongPassword",
        }),
      (error: unknown) => {
        assert.ok(error instanceof Error);
        assert.equal(error.message, "Invalid email or password.");
        return true;
      },
    );
  });

  it("includes user data in the JWT payload", async () => {
    const usersRepository = new InMemoryUsersRepository();
    const createdUser = await createTestUser(usersRepository);
    const useCase = new SignInUseCase({ usersRepository });

    const output = await useCase.execute({
      email: TEST_USER.email,
      password: TEST_USER.password,
    });

    // Decode the JWT payload (second part, base64url encoded)
    const tokenParts = output.token.split(".");
    assert.equal(tokenParts.length, 3);
    const payload = JSON.parse(Buffer.from(tokenParts[1]!, "base64url").toString());

    assert.equal(payload.sub, createdUser.id);
    assert.equal(payload.email, TEST_USER.email);
    assert.equal(payload.firstName, TEST_USER.firstName);
    assert.equal(payload.lastName, TEST_USER.lastName);
    assert.ok(payload.iat); // Issued at
    assert.ok(payload.exp); // Expiration
  });
});