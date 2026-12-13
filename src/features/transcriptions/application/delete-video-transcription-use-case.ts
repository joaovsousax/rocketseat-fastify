import { EntityNotFoundError } from "@shared/exceptions";
import type { UseCase } from "@shared/types/use-case";
import type { VideosRepository } from "@features/videos/domain/repository";
import type { TranscriptionsRepository } from "../domain/repository";
import type { DeleteVideoTranscriptionInputDTO } from "./dtos/delete-video-transcription.dto";

type DeleteVideoTranscriptionUseCaseDeps = {
  videosRepository: VideosRepository;
  transcriptionsRepository: TranscriptionsRepository;
};

export class DeleteVideoTranscriptionUseCase implements UseCase<
  DeleteVideoTranscriptionInputDTO,
  void
> {
  private readonly videosRepository: VideosRepository;
  private readonly transcriptionsRepository: TranscriptionsRepository;

  constructor({
    videosRepository,
    transcriptionsRepository,
  }: DeleteVideoTranscriptionUseCaseDeps) {
    this.videosRepository = videosRepository;
    this.transcriptionsRepository = transcriptionsRepository;
  }

  async execute({ videoId }: DeleteVideoTranscriptionInputDTO): Promise<void> {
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
