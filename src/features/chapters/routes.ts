import { DrizzleQueryError } from "drizzle-orm";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { z } from "zod";
import {
  errorResponseSchema,
  notFoundResponseSchema,
  validationErrorResponseSchema,
} from "@shared/utils/http-schema";
import { getVideoById } from "@features/videos/repository";
import { videoParamsSchema } from "@features/videos/schema";
import {
  createChapters,
  deleteChapters,
  getChaptersByVideoId,
} from "./repository";
import {
  conflictResponseSchema,
  videoChaptersResponseSchema,
} from "./schema";

const CONFLICT_MESSAGE = "Video already has chapters.";

function isUniqueViolation(error: unknown) {
  if (!(error instanceof DrizzleQueryError)) {
    return false;
  }

  const cause = error.cause as { code?: string } | undefined;

  return cause?.code === "23505";
}

export const videoChapterRoutes: FastifyPluginAsyncZod = async (app) => {
  app.post(
    "/api/v1/videos/:id/chapters",
    {
      schema: {
        tags: ["Chapters"],
        summary: "Generate chapters for a video",
        description:
          "Fetches the ready YouTube transcript with timestamps and uses Groq openai/gpt-oss-20b to write the video's thematic chapters in Brazilian Portuguese as plain text lines in the YouTube chapter format (`MM:SS Title`). A video can have only one active chapter list.",
        operationId: "createVideoChapters",
        params: videoParamsSchema,
        response: {
          201: videoChaptersResponseSchema,
          400: validationErrorResponseSchema,
          404: notFoundResponseSchema,
          409: conflictResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const { id } = request.params;

      const video = await getVideoById(id);

      if (!video) {
        return reply.status(404).send({ message: "Video not found." });
      }

      const existingChapters = await getChaptersByVideoId(id);

      if (existingChapters) {
        return reply.status(409).send({ message: CONFLICT_MESSAGE });
      }

      const chapters = await app.chapterGenerator.generate(video.videoUrl);

      try {
        const createdChapters = await createChapters(id, chapters);

        return reply.status(201).send(createdChapters);
      } catch (error) {
        // A constraint também protege contra duas requisições concorrentes.
        if (isUniqueViolation(error)) {
          return reply.status(409).send({ message: CONFLICT_MESSAGE });
        }

        throw error;
      }
    },
  );

  app.get(
    "/api/v1/videos/:id/chapters",
    {
      schema: {
        tags: ["Chapters"],
        summary: "List the chapters of a video",
        description:
          "Returns the active chapters of a video as plain text, one chapter per line in the `MM:SS Title` or `HH:MM:SS Title` format.",
        operationId: "listVideoChapters",
        params: videoParamsSchema,
        response: {
          200: videoChaptersResponseSchema,
          400: validationErrorResponseSchema,
          404: notFoundResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const { id } = request.params;

      const video = await getVideoById(id);

      if (!video) {
        return reply.status(404).send({ message: "Video not found." });
      }

      const chapters = await getChaptersByVideoId(id);

      if (!chapters) {
        return reply.status(404).send({ message: "Chapters not found." });
      }

      return chapters;
    },
  );

  app.delete(
    "/api/v1/videos/:id/chapters",
    {
      schema: {
        tags: ["Chapters"],
        summary: "Delete the chapters of a video",
        description:
          "Soft deletes the active chapter list. New chapters can be generated afterwards.",
        operationId: "deleteVideoChapters",
        params: videoParamsSchema,
        response: {
          204: z.null(),
          400: validationErrorResponseSchema,
          404: notFoundResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const { id } = request.params;

      const video = await getVideoById(id);

      if (!video) {
        return reply.status(404).send({ message: "Video not found." });
      }

      const chapters = await deleteChapters(id);

      if (!chapters) {
        return reply.status(404).send({ message: "Chapters not found." });
      }

      return reply.status(204).send(null);
    },
  );
};
