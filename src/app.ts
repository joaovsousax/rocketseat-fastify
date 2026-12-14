import "@shared/env";

import swagger from "@fastify/swagger";
import { DrizzleError, DrizzleQueryError } from "drizzle-orm";
import fastify from "fastify";
import {
  hasZodFastifySchemaValidationErrors,
  jsonSchemaTransform,
  serializerCompiler,
  validatorCompiler,
} from "fastify-type-provider-zod";
import {
  createMastraChapterGenerator,
  type VideoChapterGenerator,
} from "@features/chapters/infra/ia/chapter-generator";
import { CreateVideoChaptersUseCase } from "@features/chapters/application/create-video-chapters-use-case";
import { DeleteVideoChaptersUseCase } from "@features/chapters/application/delete-video-chapters-use-case";
import { GetVideoChaptersUseCase } from "@features/chapters/application/get-video-chapters-use-case";
import type { ChaptersRepository } from "@features/chapters/domain/repository";
import { DrizzleChaptersRepository } from "@features/chapters/infra/storage/drizzle-repository";
import { videoChapterRoutes } from "@features/chapters/interface/http/routes";
import {
  createMastraTranscriber,
  type VideoTranscriber,
} from "@features/transcriptions/infra/ia/transcriber";
import { CreateVideoTranscriptionUseCase } from "@features/transcriptions/application/create-video-transcription-use-case";
import { DeleteVideoTranscriptionUseCase } from "@features/transcriptions/application/delete-video-transcription-use-case";
import { GetVideoTranscriptionUseCase } from "@features/transcriptions/application/get-video-transcription-use-case";
import type { TranscriptionsRepository } from "@features/transcriptions/domain/repository";
import { DrizzleTranscriptionsRepository } from "@features/transcriptions/infra/storage/drizzle-repository";
import { videoTranscriptionRoutes } from "@features/transcriptions/interface/http/routes";
import { CreateVideoUseCase } from "@features/videos/application/create-video-use-case";
import { GetVideoByIdUseCase } from "@features/videos/application/get-video-by-id-use-case";
import { ListVideosUseCase } from "@features/videos/application/list-videos-use-case";
import type { VideosRepository } from "@features/videos/domain/repository";
import { DrizzleVideosRepository } from "@features/videos/infra/storage/drizzle-repository";
import { videoRoutes } from "@features/videos/interface/http/routes";
import { SignInUseCase } from "@features/auth/application/sign-in-use-case";
import { SignUpUseCase } from "@features/auth/application/sign-up-use-case";
import { RefreshTokenUseCase } from "@features/auth/application/refresh-token-use-case";
import { LogoutUseCase } from "@features/auth/application/logout-use-case";
import type { UsersRepository, RefreshTokensRepository, SessionsRepository } from "@features/users/domain/repository";
import { DrizzleUsersRepository } from "@features/users/infra/storage/drizzle-repository";
import { DrizzleRefreshTokensRepository } from "@features/users/infra/storage/drizzle-repository";
import { DrizzleSessionsRepository } from "@features/users/infra/storage/drizzle-repository";
import { authRoutes } from "@features/auth/interface/http/routes";
import { db } from "@shared/db/index";
import { UserPayload } from "@shared/types/fastify";
import { authMiddleware, setSessionsRepository } from "@features/auth/interface/http/middleware/auth-middleware";
import { rbacMiddleware } from "@features/auth/interface/http/middleware/rbac-middleware";

type DatabaseErrorCause = Error & {
  code?: string;
  detail?: string;
  constraint_name?: string;
  table_name?: string;
  column_name?: string;
};

type BuildAppOptions = {
  logger?: boolean;
  registerDocs?: boolean;
  transcriber?: VideoTranscriber;
  chapterGenerator?: VideoChapterGenerator;
  videosRepository?: VideosRepository;
  transcriptionsRepository?: TranscriptionsRepository;
  chaptersRepository?: ChaptersRepository;
  usersRepository?: UsersRepository;
  refreshTokensRepository?: RefreshTokensRepository;
  sessionsRepository?: SessionsRepository;
};

function mapDatabaseErrorCause(error: Error) {
  const cause = error.cause as DatabaseErrorCause | undefined;

  if (!cause) {
    return undefined;
  }

  return {
    message: cause.message,
    code: cause.code,
    detail: cause.detail,
    constraint: cause.constraint_name,
    table: cause.table_name,
    column: cause.column_name,
  };
}

export async function buildApp(options: BuildAppOptions = {}) {
  const {
    logger = true,
    registerDocs = true,
    transcriber = createMastraTranscriber(),
    chapterGenerator = createMastraChapterGenerator(),
    videosRepository = new DrizzleVideosRepository(db),
    transcriptionsRepository = new DrizzleTranscriptionsRepository(db),
    chaptersRepository = new DrizzleChaptersRepository(db),
    usersRepository = new DrizzleUsersRepository(db),
    refreshTokensRepository = new DrizzleRefreshTokensRepository(db),
    sessionsRepository = new DrizzleSessionsRepository(db),
  } = options;

  const createVideoUseCase = new CreateVideoUseCase({ videosRepository });
  const getVideoByIdUseCase = new GetVideoByIdUseCase({ videosRepository });
  const listVideosUseCase = new ListVideosUseCase({ videosRepository });

  const signUpUseCase = new SignUpUseCase({ usersRepository });
  const signInUseCase = new SignInUseCase({
    usersRepository,
    refreshTokensRepository,
    sessionsRepository,
  });
  const refreshTokenUseCase = new RefreshTokenUseCase({
    refreshTokensRepository,
    usersRepository,
  });
  const logoutUseCase = new LogoutUseCase({
    sessionsRepository,
    refreshTokensRepository,
  });

  // Set sessions repository for middleware
  setSessionsRepository(sessionsRepository);

  const createVideoTranscriptionUseCase = new CreateVideoTranscriptionUseCase({
    videosRepository,
    transcriptionsRepository,
    transcriber,
  });
  const getVideoTranscriptionUseCase = new GetVideoTranscriptionUseCase({
    videosRepository,
    transcriptionsRepository,
  });
  const deleteVideoTranscriptionUseCase = new DeleteVideoTranscriptionUseCase({
    videosRepository,
    transcriptionsRepository,
  });

  const createVideoChaptersUseCase = new CreateVideoChaptersUseCase({
    videosRepository,
    chaptersRepository,
    chapterGenerator,
  });
  const getVideoChaptersUseCase = new GetVideoChaptersUseCase({
    videosRepository,
    chaptersRepository,
  });
  const deleteVideoChaptersUseCase = new DeleteVideoChaptersUseCase({
    videosRepository,
    chaptersRepository,
  });

  const app = fastify({ logger });

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  app.setErrorHandler<Error & { statusCode?: number }>(
    (error, _request, reply) => {
      if (hasZodFastifySchemaValidationErrors(error)) {
        return reply.status(400).send({
          message: "Validation error.",
          errors: error.validation.map((issue) => ({
            field: issue.instancePath.replace(/^\//, "") || "body",
            message: issue.message,
          })),
        });
      }

      if (error instanceof DrizzleQueryError) {
        app.log.error(error);

        return reply.status(500).send({
          message: "Database query error.",
          query: error.query,
          params: error.params,
          cause: mapDatabaseErrorCause(error),
        });
      }

      if (error instanceof DrizzleError) {
        app.log.error(error);

        return reply.status(500).send({
          message: "Database error.",
          cause: mapDatabaseErrorCause(error),
        });
      }

      if (
        error.statusCode &&
        error.statusCode >= 400 &&
        error.statusCode < 500
      ) {
        return reply.status(error.statusCode).send({ message: error.message });
      }

      // Handle specific auth errors
      if (error.message === "Invalid email or password.") {
        return reply.status(401).send({ message: error.message });
      }

      if (error.message === "Email already registered.") {
        return reply.status(409).send({ message: error.message });
      }

      // Handle refresh token errors
      if (
        error.message === "Refresh token expired. Please sign in again." ||
        error.message === "Invalid refresh token." ||
        error.message === "Invalid token type." ||
        error.message === "Refresh token not found or revoked." ||
        error.message === "Refresh token expired or revoked. Please sign in again." ||
        error.message === "User not found." ||
        error.message === "User account is deactivated."
      ) {
        return reply.status(401).send({ message: error.message });
      }

      app.log.error(error);

      return reply.status(500).send({ message: error.message });
    },
  );

  app.decorate("createVideoUseCase", createVideoUseCase);
  app.decorate("getVideoByIdUseCase", getVideoByIdUseCase);
  app.decorate("listVideosUseCase", listVideosUseCase);
  app.decorate(
    "createVideoTranscriptionUseCase",
    createVideoTranscriptionUseCase,
  );
  app.decorate("getVideoTranscriptionUseCase", getVideoTranscriptionUseCase);
  app.decorate(
    "deleteVideoTranscriptionUseCase",
    deleteVideoTranscriptionUseCase,
  );
  app.decorate("createVideoChaptersUseCase", createVideoChaptersUseCase);
  app.decorate("getVideoChaptersUseCase", getVideoChaptersUseCase);
  app.decorate("deleteVideoChaptersUseCase", deleteVideoChaptersUseCase);
  app.decorate("signUpUseCase", signUpUseCase);
  app.decorate("signInUseCase", signInUseCase);
  app.decorate("refreshTokenUseCase", refreshTokenUseCase);
  app.decorate("logoutUseCase", logoutUseCase);
  app.decorateRequest("user", null as unknown as UserPayload);

  app.addHook("onRequest", authMiddleware);
  app.addHook("onRequest", rbacMiddleware);

  if (registerDocs) {
    await app.register(swagger, {
      openapi: {
        openapi: "3.1.0",
        info: {
          title: "Videos API",
          description: "API for managing YouTube videos.",
          version: "1.0.0",
        },
        servers: [
          { url: "http://localhost:3333", description: "Local development" },
        ],
        tags: [
          {
            name: "Videos",
            description: "Create and list videos.",
          },
          {
            name: "Transcriptions",
            description: "Generate, read and delete video transcriptions.",
          },
          {
            name: "Chapters",
            description: "Generate, list and delete video chapters.",
          },
          {
            name: "Auth",
            description: "Authentication and user management.",
          },
        ],
      },
      transform: jsonSchemaTransform,
    });

    await app.register(import("@scalar/fastify-api-reference"), {
      routePrefix: "/api/docs",
      configuration: {
        title: "Videos API Reference",
      },
    });
  }

  await app.register(videoRoutes);
  await app.register(videoTranscriptionRoutes);
  await app.register(videoChapterRoutes);
  await app.register(authRoutes);

  return app;
}
