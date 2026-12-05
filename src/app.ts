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
} from "@features/chapters/chapter-generator";
import { videoChapterRoutes } from "@features/chapters/routes";
import {
  createMastraTranscriber,
  type VideoTranscriber,
} from "@features/transcriptions/transcriber";
import { videoTranscriptionRoutes } from "@features/transcriptions/routes";
import { videoRoutes } from "@features/videos/routes";
import { UserPayload } from "@shared/types/fastify";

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
  } = options;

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

      app.log.error(error);

      return reply.status(500).send({ message: error.message });
    },
  );

  app.decorate("transcriber", transcriber);
  app.decorate("chapterGenerator", chapterGenerator);
  app.decorateRequest("user", null as unknown as UserPayload);

  app.addHook("onRequest", async (request) => {
    request.user = {
      id: "mock-id",
      name: "Mock name",
      email: "mock@mail.co",
    };
  });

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

  return app;
}
