import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import {
  errorResponseSchema,
  notFoundResponseSchema,
  validationErrorResponseSchema,
} from "@shared/utils/http-schema";
import {
  createVideoBodySchema,
  createVideoResponseSchema,
  listVideosResponseSchema,
  videoParamsSchema,
  videoResponseSchema,
} from "../../schema";
import { CreateVideoHandler } from "./handlers/create-video-handler";
import { GetVideoByIdHandler } from "./handlers/get-video-by-id-handler";
import { ListVideosHandler } from "./handlers/list-videos-handler";

export const videoRoutes: FastifyPluginAsyncZod = async (app) => {
  const listVideosHandler = new ListVideosHandler({
    listVideosUseCase: app.listVideosUseCase,
  });
  const getVideoByIdHandler = new GetVideoByIdHandler({
    getVideoByIdUseCase: app.getVideoByIdUseCase,
  });
  const createVideoHandler = new CreateVideoHandler({
    createVideoUseCase: app.createVideoUseCase,
  });

  app.get(
    "/api/v2/video",
    {
      schema: {
        tags: ["Videos"],
        summary: "List videos",
        description:
          "Returns all videos ordered by creation date, newest first.",
        operationId: "listVideos",
        response: {
          200: listVideosResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    listVideosHandler.handle.bind(listVideosHandler),
  );

  app.get(
    "/api/v2/video/:id",
    {
      schema: {
        tags: ["Videos"],
        summary: "Get video by ID",
        description: "Returns a single video by ID.",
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
    getVideoByIdHandler.handle.bind(getVideoByIdHandler),
  );

  app.post(
    "/api/v2/video",
    {
      schema: {
        tags: ["Videos"],
        summary: "Create video",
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
    createVideoHandler.handle.bind(createVideoHandler),
  );
};
