import { EntityAlreadyExistsError, EntityNotFoundError } from "@shared/exceptions";
import { isUniqueViolation } from "@shared/db/errors";
import type { VideosRepository } from "@features/videos/repository";
import type { VideoTranscriber } from "../transcriber";
import type {
  TranscriptionsRepository,
  TranscriptionProjection,
} from "../repository";

type CreateVideoTranscriptionUseCaseDeps = {
  videosRepository: VideosRepository;
  transcriptionsRepository: TranscriptionsRepository;
  transcriber: VideoTranscriber;
};

type CreateVideoTranscriptionInput = {
  videoId: string;
};

export class CreateVideoTranscriptionUseCase {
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
  }: CreateVideoTranscriptionInput): Promise<TranscriptionProjection> {
    const video = await this.videosRepository.getVideoById(videoId);
    if (!video) {
      throw new EntityNotFoundError("Video");
    }

    const existingTranscription =
      await this.transcriptionsRepository.getTranscriptionByVideoId(videoId);
    if (existingTranscription) {
      throw new EntityAlreadyExistsError(
        "Video already has a transcription.",
      );
    }

    const content = await this.transcriber.transcribe(video.videoUrl);

    try {
      return await this.transcriptionsRepository.createTranscription(
        videoId,
        content,
      );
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
