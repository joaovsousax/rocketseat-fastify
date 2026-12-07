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
import { CreateVideoTranscriptionHandler } from "./handlers/create-video-transcription-handler";
import { DeleteVideoTranscriptionHandler } from "./handlers/delete-video-transcription-handler";
import { GetVideoTranscriptionHandler } from "./handlers/get-video-transcription-handler";

export const videoTranscriptionRoutes: FastifyPluginAsyncZod = async (app) => {
  const createVideoTranscriptionHandler = new CreateVideoTranscriptionHandler({
    videosRepository: app.videosRepository,
    transcriptionsRepository: app.transcriptionsRepository,
    transcriber: app.transcriber,
  });
  const getVideoTranscriptionHandler = new GetVideoTranscriptionHandler({
    videosRepository: app.videosRepository,
    transcriptionsRepository: app.transcriptionsRepository,
  });
  const deleteVideoTranscriptionHandler = new DeleteVideoTranscriptionHandler({
    videosRepository: app.videosRepository,
    transcriptionsRepository: app.transcriptionsRepository,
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
    createVideoTranscriptionHandler.handle.bind(createVideoTranscriptionHandler),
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
    getVideoTranscriptionHandler.handle.bind(getVideoTranscriptionHandler),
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
    deleteVideoTranscriptionHandler.handle.bind(deleteVideoTranscriptionHandler),
  );
};
