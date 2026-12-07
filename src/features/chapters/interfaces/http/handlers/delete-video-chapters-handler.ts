import type { FastifyReply, FastifyRequest } from "fastify";
import type { VideosRepository } from "@features/videos/repository";
import type { ChaptersRepository } from "../../../repository";

type VideoParams = { id: string };
type VideoRequest = FastifyRequest<{ Params: VideoParams }>;

type DeleteVideoChaptersHandlerDeps = {
  videosRepository: VideosRepository;
  chaptersRepository: ChaptersRepository;
};

export class DeleteVideoChaptersHandler {
  private readonly videosRepository: VideosRepository;
  private readonly chaptersRepository: ChaptersRepository;

  constructor({ videosRepository, chaptersRepository }: DeleteVideoChaptersHandlerDeps) {
    this.videosRepository = videosRepository;
    this.chaptersRepository = chaptersRepository;
  }

  async handle(request: VideoRequest, reply: FastifyReply) {
    const { id } = request.params;

    const video = await this.videosRepository.getVideoById(id);
    if (!video) {
      return reply.status(404).send({ message: "Video not found." });
    }

    const chapters = await this.chaptersRepository.deleteChapters(id);
    if (!chapters) {
      return reply.status(404).send({ message: "Chapters not found." });
    }

    return reply.status(204).send(null);
  }
}
