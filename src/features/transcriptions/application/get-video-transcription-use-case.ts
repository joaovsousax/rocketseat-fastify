import { EntityNotFoundError } from "@shared/exceptions";
import type { VideosRepository } from "@features/videos/repository";
import type {
  TranscriptionsRepository,
  TranscriptionProjection,
} from "../repository";

type GetVideoTranscriptionUseCaseDeps = {
  videosRepository: VideosRepository;
  transcriptionsRepository: TranscriptionsRepository;
};

type GetVideoTranscriptionInput = {
  videoId: string;
};

export class GetVideoTranscriptionUseCase {
  private readonly videosRepository: VideosRepository;
  private readonly transcriptionsRepository: TranscriptionsRepository;

  constructor({
    videosRepository,
    transcriptionsRepository,
  }: GetVideoTranscriptionUseCaseDeps) {
    this.videosRepository = videosRepository;
    this.transcriptionsRepository = transcriptionsRepository;
  }

  async execute({
    videoId,
  }: GetVideoTranscriptionInput): Promise<TranscriptionProjection> {
    const video = await this.videosRepository.getVideoById(videoId);
    if (!video) {
      throw new EntityNotFoundError("Video");
    }

    const transcription =
      await this.transcriptionsRepository.getTranscriptionByVideoId(videoId);
    if (!transcription) {
      throw new EntityNotFoundError("Transcription");
    }

    return transcription;
  }
}
