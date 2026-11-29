import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import {
  createVideo,
  getLegacyVideoById,
  getLegacyVideos,
  getVideoById,
  getVideos,
} from "../db/videos";
import {
  errorResponseSchema,
  notFoundResponseSchema,
  validationErrorResponseSchema,
} from "../schemas/http";
import {
  createLegacyVideoResponseSchema,
  createVideoBodySchema,
  createVideoResponseSchema,
  legacyVideoResponseSchema,
  listLegacyVideosResponseSchema,
  listVideosResponseSchema,
  videoParamsSchema,
  videoResponseSchema,
} from "../schemas/videos";
import { extractVideoId } from "../utils/youtube";

export const videoRoutes: FastifyPluginAsyncZod = async (app) => {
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
    async () => {
      return getLegacyVideos();
    },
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
    async (request, reply) => {
      const { id } = request.params;

      const video = await getLegacyVideoById(id);

      if (!video) {
        return reply.status(404).send({ message: "Video not found." });
      }

      return video;
    },
  );

  app.post(
    "/api/v1/video",
    {
      schema: {
        tags: ["Videos"],
        summary: "Create video",
        description:
          "Creates a video from the given URL and returns the created video. The video content is currently mocked.",
        operationId: "createLegacyVideo",
        body: createVideoBodySchema,
        response: {
          201: createLegacyVideoResponseSchema,
          400: validationErrorResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const { url } = request.body;

      const videoId = extractVideoId(url);

      const video = await createVideo(url, videoId, request.user.id);

      return reply.status(201).send({
        id: video.id,
        createdBy: video.createdBy,
        createdAt: video.createdAt,
        updatedAt: video.updatedAt,
        content: video.content,
        youtubeUrl: video.youtubeUrl,
        youtubeId: video.youtubeId,
      });
    },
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
    async () => {
      return getVideos();
    },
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
    async (request, reply) => {
      const { id } = request.params;

      const video = await getVideoById(id);

      if (!video) {
        return reply.status(404).send({ message: "Video not found." });
      }

      return video;
    },
  );

  app.post(
    "/api/v2/video",
    {
      schema: {
        tags: ["Videos"],
        summary: "Create video (v2)",
        description:
          "Creates a video from the given URL and returns the created video. The video content is currently mocked.",
        operationId: "createVideo",
        body: createVideoBodySchema,
        response: {
          201: createVideoResponseSchema,
          400: validationErrorResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const { url } = request.body;

      const videoId = extractVideoId(url);

      const video = await createVideo(url, videoId, request.user.id);

      return reply.status(201).send({
        id: video.id,
        createdBy: video.createdBy,
        createdAt: video.createdAt,
        updatedAt: video.updatedAt,
        content: video.content,
        videoUrl: video.videoUrl,
        videoId: video.videoId,
      });
    },
  );
};
