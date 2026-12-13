import {
  EntityAlreadyExistsError,
  EntityNotFoundError,
} from "@shared/exceptions";
import { isUniqueViolation } from "@shared/db/errors";
import type { UseCase } from "@shared/types/use-case";
import type { VideosRepository } from "@features/videos/domain/repository";
import type { VideoTranscriber } from "../infra/ia/transcriber";
import { Transcription } from "../domain/transcription";
import type { TranscriptionsRepository } from "../domain/repository";
import type {
  CreateVideoTranscriptionInputDTO,
  CreateVideoTranscriptionOutputDTO,
} from "./dtos/create-video-transcription.dto";
import { toTranscriptionOutputDTO } from "./dtos/transcription.mapper";

type CreateVideoTranscriptionUseCaseDeps = {
  videosRepository: VideosRepository;
  transcriptionsRepository: TranscriptionsRepository;
  transcriber: VideoTranscriber;
};

export class CreateVideoTranscriptionUseCase implements UseCase<
  CreateVideoTranscriptionInputDTO,
  CreateVideoTranscriptionOutputDTO
> {
  private readonly videosRepository: VideosRepository;
  private readonly transcriptionsRepository: TranscriptionsRepository;
  private readonly transcriber: VideoTranscriber;

  constructor({
    videosRepository,
    transcriptionsRepository,
    transcriber,
  }: CreateVideoTranscriptionUseCaseDeps) {
    this.videosRepository = videosRepository;
    this.transcriptionsRepository = transcriptionsRepository;
    this.transcriber = transcriber;
  }

  async execute({
    videoId,
  }: CreateVideoTranscriptionInputDTO): Promise<CreateVideoTranscriptionOutputDTO> {
    const video = await this.videosRepository.getVideoById(videoId);
    if (!video) {
      throw new EntityNotFoundError("Video");
    }

    const existingTranscription =
      await this.transcriptionsRepository.getTranscriptionByVideoId(videoId);
    if (existingTranscription) {
      throw new EntityAlreadyExistsError("Video already has a transcription.");
    }

    const content = await this.transcriber.transcribe(video.videoUrl);
    const transcription = Transcription.create({ videoId, content });

    try {
      const created =
        await this.transcriptionsRepository.createTranscription(transcription);
      return toTranscriptionOutputDTO(created);
    } catch (error) {
      // A constraint também protege contra duas requisições concorrentes.
      if (isUniqueViolation(error)) {
        throw new EntityAlreadyExistsError(
          "Video already has a transcription.",
        );
      }

      throw error;
    }
  }
}
