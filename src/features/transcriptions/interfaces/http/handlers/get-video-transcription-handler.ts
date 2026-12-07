import type { FastifyReply, FastifyRequest } from "fastify";
import type { VideosRepository } from "@features/videos/repository";
import type { TranscriptionsRepository } from "../../../repository";

type VideoParams = { id: string };
type VideoRequest = FastifyRequest<{ Params: VideoParams }>;

type GetVideoTranscriptionHandlerDeps = {
  videosRepository: VideosRepository;
  transcriptionsRepository: TranscriptionsRepository;
};

export class GetVideoTranscriptionHandler {
  private readonly videosRepository: VideosRepository;
  private readonly transcriptionsRepository: TranscriptionsRepository;

  constructor({
    videosRepository,
    transcriptionsRepository,
  }: GetVideoTranscriptionHandlerDeps) {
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
      await this.transcriptionsRepository.getTranscriptionByVideoId(id);
    if (!transcription) {
      return reply.status(404).send({ message: "Transcription not found." });
    }

    return transcription;
  }
}
