import { DrizzleQueryError } from "drizzle-orm";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { z } from "zod";
import {
  createTranscription,
  deleteTranscription,
  getTranscriptionByVideoId,
} from "../db/video-transcriptions";
import { getVideoById } from "../db/videos";
import {
  errorResponseSchema,
  notFoundResponseSchema,
  validationErrorResponseSchema,
} from "../schemas/http";
import {
  conflictResponseSchema,
  videoTranscriptionResponseSchema,
} from "../schemas/video-transcriptions";
import { videoParamsSchema } from "../schemas/videos";

const CONFLICT_MESSAGE = "Video already has a transcription.";

function isUniqueViolation(error: unknown) {
  if (!(error instanceof DrizzleQueryError)) {
    return false;
  }

  const cause = error.cause as { code?: string } | undefined;

  return cause?.code === "23505";
}

export const videoTranscriptionRoutes: FastifyPluginAsyncZod = async (app) => {
  app.post(
    "/api/v1/videos/:id/transcriptions",
    {
      schema: {
        tags: ["Transcriptions"],
        summary: "Generate a transcription for a video",
        description:
          "Fetches the ready YouTube transcript with a Mastra tool and uses Groq openai/gpt-oss-20b to structure it into clear Brazilian Portuguese Markdown. A video can have only one active transcription.",
        operationId: "createVideoTranscription",
        params: videoParamsSchema,
        response: {
          201: videoTranscriptionResponseSchema,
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

      const existingTranscription = await getTranscriptionByVideoId(id);

      if (existingTranscription) {
        return reply.status(409).send({ message: CONFLICT_MESSAGE });
      }

      const content = await app.transcriber.transcribe(video.videoUrl);

      try {
        const transcription = await createTranscription(id, content);

        return reply.status(201).send(transcription);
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
    "/api/v1/videos/:id/transcriptions",
    {
      schema: {
        tags: ["Transcriptions"],
        summary: "Get the transcription of a video",
        description:
          "Returns the active transcription of a video in Brazilian Portuguese.",
        operationId: "getVideoTranscription",
        params: videoParamsSchema,
        response: {
          200: videoTranscriptionResponseSchema,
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

      const transcription = await getTranscriptionByVideoId(id);

      if (!transcription) {
        return reply
          .status(404)
          .send({ message: "Transcription not found." });
      }

      return transcription;
    },
  );

  app.delete(
    "/api/v1/videos/:id/transcriptions",
    {
      schema: {
        tags: ["Transcriptions"],
        summary: "Delete the transcription of a video",
        description:
          "Soft deletes the active transcription. A new transcription can be generated afterwards.",
        operationId: "deleteVideoTranscription",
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

      const transcription = await deleteTranscription(id);

      if (!transcription) {
        return reply
          .status(404)
          .send({ message: "Transcription not found." });
      }

      return reply.status(204).send(null);
    },
  );
};
