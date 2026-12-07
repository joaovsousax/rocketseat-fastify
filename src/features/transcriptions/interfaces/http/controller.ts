import { DrizzleQueryError } from "drizzle-orm";
import type { FastifyReply, FastifyRequest } from "fastify";
import type { VideosRepository } from "@features/videos/repository";
import type { TranscriptionsRepository } from "../../repository";
import type { VideoTranscriber } from "../../transcriber";

const CONFLICT_MESSAGE = "Video already has a transcription.";

function isUniqueViolation(error: unknown) {
  if (!(error instanceof DrizzleQueryError)) {
    return false;
  }

  const cause = error.cause as { code?: string } | undefined;
  return cause?.code === "23505";
}

type VideoParams = { id: string };
type VideoRequest = FastifyRequest<{ Params: VideoParams }>;

type TranscriptionsControllerDeps = {
  videosRepository: VideosRepository;
  transcriptionsRepository: TranscriptionsRepository;
  transcriber: VideoTranscriber;
};

export class TranscriptionsController {
  private readonly videosRepository: VideosRepository;
  private readonly transcriptionsRepository: TranscriptionsRepository;
  private readonly transcriber: VideoTranscriber;

  constructor({
    videosRepository,
    transcriptionsRepository,
    transcriber,
  }: TranscriptionsControllerDeps) {
    this.videosRepository = videosRepository;
    this.transcriptionsRepository = transcriptionsRepository;
    this.transcriber = transcriber;
  }

  async create(request: VideoRequest, reply: FastifyReply) {
    const { id } = request.params;

    const video = await this.videosRepository.getVideoById(id);
    if (!video) {
      return reply.status(404).send({ message: "Video not found." });
    }

    const existingTranscription =
      await this.transcriptionsRepository.getTranscriptionByVideoId(id);
    if (existingTranscription) {
      return reply.status(409).send({ message: CONFLICT_MESSAGE });
    }

    const content = await this.transcriber.transcribe(video.videoUrl);

    try {
      const transcription =
        await this.transcriptionsRepository.createTranscription(id, content);

      return reply.status(201).send(transcription);
    } catch (error) {
      // A constraint também protege contra duas requisições concorrentes.
      if (isUniqueViolation(error)) {
        return reply.status(409).send({ message: CONFLICT_MESSAGE });
      }

      throw error;
    }
  }

  async getByVideoId(request: VideoRequest, reply: FastifyReply) {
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

  async delete(request: VideoRequest, reply: FastifyReply) {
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
