import type { FastifyInstance } from "fastify";
import jwt from "jsonwebtoken";
import { buildApp } from "../../src/app";
import { User } from "@features/users/domain/user";
import { hashPassword } from "@shared/utils/password";
import { createFakeChapterGenerator } from "./chapter-generator";
import {
  createInMemoryRepositories,
  type InMemoryChaptersRepository,
  type InMemoryTranscriptionsRepository,
  type InMemoryUsersRepository,
  type InMemoryVideosRepository,
  type InMemoryRefreshTokensRepository,
  type InMemorySessionsRepository,
} from "./in-memory-repositories";
import { createFakeTranscriber } from "./transcriber";

export interface TestAuth {
  token: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    role: "user" | "admin";
  };
}

export async function createTestUserAndToken(
  repositories: Awaited<ReturnType<typeof createInMemoryRepositories>>,
  overrides: Partial<{
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    role: "user" | "admin";
  }> = {},
): Promise<TestAuth> {
  const user = User.create({
    firstName: overrides.firstName ?? "John",
    lastName: overrides.lastName ?? "Doe",
    email: overrides.email ?? "john.doe@example.com",
    password: await hashPassword(overrides.password ?? "securePassword123"),
    role: overrides.role ?? "user",
  });

  repositories.usersRepository.seed(user);

  const jwtSecret = process.env.JWT_SECRET ?? "test-jwt-secret-for-unit-tests";

  // Generate access token (short-lived, 15 minutes) - include role
  const accessToken = jwt.sign(
    {
      sub: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      type: "access",
    },
    jwtSecret,
    { expiresIn: "15m" },
  );

  // Create session in database
  const { Session } = await import("@features/users/domain/session");
  const accessTokenExpiresAt = new Date();
  accessTokenExpiresAt.setMinutes(accessTokenExpiresAt.getMinutes() + 15);

  const session = Session.create({
    userId: user.id,
    token: accessToken,
    expiresAt: accessTokenExpiresAt,
  });

  await repositories.sessionsRepository.createSession(session);

  return {
    token: accessToken,
    user: {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      role: user.role,
    },
  };
}

export function authHeaders(token: string) {
  return { authorization: `Bearer ${token}` };
}

type InMemoryApp = {
  app: FastifyInstance;
  repositories: {
    videosRepository: InMemoryVideosRepository;
    chaptersRepository: InMemoryChaptersRepository;
    transcriptionsRepository: InMemoryTranscriptionsRepository;
    usersRepository: InMemoryUsersRepository;
    refreshTokensRepository: InMemoryRefreshTokensRepository;
    sessionsRepository: InMemorySessionsRepository;
  };
  transcriber: ReturnType<typeof createFakeTranscriber>;
  chapterGenerator: ReturnType<typeof createFakeChapterGenerator>;
};

type BuildInMemoryAppOptions = {
  registerDocs?: boolean;
  chapterContent?: string;
  transcriptionContent?: string;
  /**
   * Quando `false`, a aplicação não é inicializada (`ready()`), permitindo
   * registrar rotas extras antes de chamar `app.ready()` no próprio teste.
   */
  ready?: boolean;
};

/**
 * Monta a aplicação com repositórios em memória e geradores determinísticos,
 * sem banco de dados, rede ou chamadas à Groq.
 */
export async function buildInMemoryApp(
  options: BuildInMemoryAppOptions = {},
): Promise<InMemoryApp> {
  const repositories = createInMemoryRepositories();
  const transcriber = createFakeTranscriber(options.transcriptionContent);
  const chapterGenerator = createFakeChapterGenerator(options.chapterContent);

  const app = await buildApp({
    logger: false,
    registerDocs: options.registerDocs ?? false,
    ...repositories,
    transcriber: transcriber.transcriber,
    chapterGenerator: chapterGenerator.chapterGenerator,
  });

  if (options.ready ?? true) {
    await app.ready();
  }

  return { app, repositories, transcriber, chapterGenerator };
}
