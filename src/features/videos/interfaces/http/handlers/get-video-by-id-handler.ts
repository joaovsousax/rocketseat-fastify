import type { FastifyReply, FastifyRequest } from "fastify";
import type { VideosRepository } from "../../../repository";

type VideoParams = { id: string };
type GetVideoRequest = FastifyRequest<{ Params: VideoParams }>;

export class GetVideoByIdHandler {
  constructor(private readonly videosRepository: VideosRepository) {}

  async handle(request: GetVideoRequest, reply: FastifyReply) {
    const { id } = request.params;
    const video = await this.videosRepository.getVideoById(id);

    if (!video) {
      return reply.status(404).send({ message: "Video not found." });
    }

    return video;
  }
}
