import { EntityNotFoundError } from "@shared/exceptions";
import type { UseCase } from "@shared/types/use-case";
import type { VideosRepository } from "@features/videos/domain/repository";
import type { TranscriptionsRepository } from "../domain/repository";
import type {
  GetVideoTranscriptionInputDTO,
  GetVideoTranscriptionOutputDTO,
} from "./dtos/get-video-transcription.dto";
import { toTranscriptionOutputDTO } from "./dtos/transcription.mapper";

type GetVideoTranscriptionUseCaseDeps = {
  videosRepository: VideosRepository;
  transcriptionsRepository: TranscriptionsRepository;
};

export class GetVideoTranscriptionUseCase implements UseCase<
  GetVideoTranscriptionInputDTO,
  GetVideoTranscriptionOutputDTO
> {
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
  }: GetVideoTranscriptionInputDTO): Promise<GetVideoTranscriptionOutputDTO> {
    const video = await this.videosRepository.getVideoById(videoId);
    if (!video) {
      throw new EntityNotFoundError("Video");
    }

    const transcription =
      await this.transcriptionsRepository.getTranscriptionByVideoId(videoId);
    if (!transcription) {
      throw new EntityNotFoundError("Transcription");
    }

    return toTranscriptionOutputDTO(transcription);
  }
}
