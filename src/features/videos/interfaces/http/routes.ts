import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import {
  errorResponseSchema,
  notFoundResponseSchema,
  validationErrorResponseSchema,
} from "@shared/utils/http-schema";
import {
  createLegacyVideoResponseSchema,
  createVideoBodySchema,
  createVideoResponseSchema,
  legacyVideoResponseSchema,
  listLegacyVideosResponseSchema,
  listVideosResponseSchema,
  videoParamsSchema,
  videoResponseSchema,
} from "../../schema";
import { VideosController } from "./controller";

export const videoRoutes: FastifyPluginAsyncZod = async (app) => {
  const controller = new VideosController(app.videosRepository);

  app.get(
    "/api/v1/video",
    {
      schema: {
        tags: ["Videos"],
        summary: "List videos",
        description:
          "Returns all videos ordered by creation date, newest first. Exposes the legacy YouTube URL and ID fields.",
        operationId: "listLegacyVideos",
        response: {
          200: listLegacyVideosResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    controller.listLegacy.bind(controller),
  );

  app.get(
    "/api/v1/video/:id",
    {
      schema: {
        tags: ["Videos"],
        summary: "Get video by ID",
        description:
          "Returns a single video by ID. Exposes the legacy YouTube URL and ID fields.",
        operationId: "getLegacyVideo",
        params: videoParamsSchema,
        response: {
          200: legacyVideoResponseSchema,
          400: validationErrorResponseSchema,
          404: notFoundResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    controller.getLegacyById.bind(controller),
  );

  app.post(
    "/api/v1/video",
    {
      schema: {
        tags: ["Videos"],
        summary: "Create video",
        description:
          "Creates a video from the given URL and returns the created video.",
        operationId: "createLegacyVideo",
        body: createVideoBodySchema,
        response: {
          201: createLegacyVideoResponseSchema,
          400: validationErrorResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    controller.createLegacy.bind(controller),
  );

  app.get(
    "/api/v2/video",
    {
      schema: {
        tags: ["Videos"],
        summary: "List videos (v2)",
        description:
          "Returns all videos ordered by creation date, newest first. Exposes the video URL and ID fields.",
        operationId: "listVideos",
        response: {
          200: listVideosResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    controller.list.bind(controller),
  );

  app.get(
    "/api/v2/video/:id",
    {
      schema: {
        tags: ["Videos"],
        summary: "Get video by ID (v2)",
        description:
          "Returns a single video by ID. Exposes the video URL and ID fields.",
        operationId: "getVideo",
        params: videoParamsSchema,
        response: {
          200: videoResponseSchema,
          400: validationErrorResponseSchema,
          404: notFoundResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    controller.getById.bind(controller),
  );

  app.post(
    "/api/v2/video",
    {
      schema: {
        tags: ["Videos"],
        summary: "Create video (v2)",
        description:
          "Creates a video from the given URL and returns the created video.",
        operationId: "createVideo",
        body: createVideoBodySchema,
        response: {
          201: createVideoResponseSchema,
          400: validationErrorResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    controller.create.bind(controller),
  );
};
