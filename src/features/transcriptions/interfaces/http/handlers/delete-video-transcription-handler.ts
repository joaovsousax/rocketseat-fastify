import type { FastifyReply, FastifyRequest } from "fastify";
import type { VideosRepository } from "@features/videos/repository";
import type { TranscriptionsRepository } from "../../../repository";

type VideoParams = { id: string };
type VideoRequest = FastifyRequest<{ Params: VideoParams }>;

type DeleteVideoTranscriptionHandlerDeps = {
  videosRepository: VideosRepository;
  transcriptionsRepository: TranscriptionsRepository;
};

export class DeleteVideoTranscriptionHandler {
  private readonly videosRepository: VideosRepository;
  private readonly transcriptionsRepository: TranscriptionsRepository;

  constructor({
    videosRepository,
    transcriptionsRepository,
  }: DeleteVideoTranscriptionHandlerDeps) {
    this.videosRepository = videosRepository;
    this.transcriptionsRepository = transcriptionsRepository;
  }

  async handle(request: VideoRequest, reply: FastifyReply) {
    const { id } = request.params;

    const video = await this.videosRepository.getVideoById(id);
    if (!video) {
      return reply.status(404).send({ message: "Video not found." });
    }

    const transcription =
      await this.transcriptionsRepository.deleteTranscription(id);
    if (!transcription) {
      return reply.status(404).send({ message: "Transcription not found." });
    }

    return reply.status(204).send(null);
  }
}
