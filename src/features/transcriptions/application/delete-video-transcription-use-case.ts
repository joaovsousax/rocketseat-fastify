import { EntityNotFoundError } from "@shared/exceptions";
import type { VideosRepository } from "@features/videos/repository";
import type { TranscriptionsRepository } from "../repository";

type DeleteVideoTranscriptionUseCaseDeps = {
  videosRepository: VideosRepository;
  transcriptionsRepository: TranscriptionsRepository;
};

type DeleteVideoTranscriptionInput = {
  videoId: string;
};

export class DeleteVideoTranscriptionUseCase {
  private readonly videosRepository: VideosRepository;
  private readonly transcriptionsRepository: TranscriptionsRepository;

  constructor({
    videosRepository,
    transcriptionsRepository,
  }: DeleteVideoTranscriptionUseCaseDeps) {
    this.videosRepository = videosRepository;
    this.transcriptionsRepository = transcriptionsRepository;
  }

  async execute({ videoId }: DeleteVideoTranscriptionInput): Promise<void> {
    const video = await this.videosRepository.getVideoById(videoId);
    if (!video) {
      throw new EntityNotFoundError("Video");
    }

    const transcription =
      await this.transcriptionsRepository.deleteTranscription(videoId);
    if (!transcription) {
      throw new EntityNotFoundError("Transcription");
    }
  }
}
