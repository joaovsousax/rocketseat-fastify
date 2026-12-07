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
  videoChaptersResponseSchema,
} from "../../schema";
import { CreateVideoChaptersHandler } from "./handlers/create-video-chapters-handler";
import { DeleteVideoChaptersHandler } from "./handlers/delete-video-chapters-handler";
import { GetVideoChaptersHandler } from "./handlers/get-video-chapters-handler";

export const videoChapterRoutes: FastifyPluginAsyncZod = async (app) => {
  const createVideoChaptersHandler = new CreateVideoChaptersHandler({
    videosRepository: app.videosRepository,
    chaptersRepository: app.chaptersRepository,
    chapterGenerator: app.chapterGenerator,
  });
  const getVideoChaptersHandler = new GetVideoChaptersHandler({
    videosRepository: app.videosRepository,
    chaptersRepository: app.chaptersRepository,
  });
  const deleteVideoChaptersHandler = new DeleteVideoChaptersHandler({
    videosRepository: app.videosRepository,
    chaptersRepository: app.chaptersRepository,
  });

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
    createVideoChaptersHandler.handle.bind(createVideoChaptersHandler),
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
    getVideoChaptersHandler.handle.bind(getVideoChaptersHandler),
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
    deleteVideoChaptersHandler.handle.bind(deleteVideoChaptersHandler),
  );
};
