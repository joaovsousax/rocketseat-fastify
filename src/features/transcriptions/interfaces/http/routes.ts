import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { z } from "zod";
import {
  errorResponseSchema,
  notFoundResponseSchema,
  validationErrorResponseSchema,
} from "@shared/utils/http-schema";
import { videoParamsSchema } from "@features/videos/schema";
import {
  conflictResponseSchema,
  videoTranscriptionResponseSchema,
} from "../../schema";
import { TranscriptionsController } from "./controller";

export const videoTranscriptionRoutes: FastifyPluginAsyncZod = async (app) => {
  const controller = new TranscriptionsController({
    videosRepository: app.videosRepository,
    transcriptionsRepository: app.transcriptionsRepository,
    transcriber: app.transcriber,
  });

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
    controller.create.bind(controller),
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
    controller.getByVideoId.bind(controller),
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
    controller.delete.bind(controller),
  );
};
