import type { FastifyReply, FastifyRequest } from "fastify";
import type { VideosRepository } from "../../../repository";
import type { CreateVideoBody } from "../../../schema";
import { extractVideoId } from "../../../youtube";

type CreateVideoRequest = FastifyRequest<{ Body: CreateVideoBody }>;

export class CreateVideoHandler {
  constructor(private readonly videosRepository: VideosRepository) {}

  async handle(request: CreateVideoRequest, reply: FastifyReply) {
    const { url } = request.body;
    const videoId = extractVideoId(url);

    const video = await this.videosRepository.createVideo(
      url,
      videoId,
      request.user.id,
    );

    return reply.status(201).send({
      id: video.id,
      createdBy: video.createdBy,
      createdAt: video.createdAt,
      updatedAt: video.updatedAt,
      videoUrl: video.videoUrl,
      videoId: video.videoId,
    });
  }
}
