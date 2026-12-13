import { EntityNotFoundError } from "@shared/exceptions";
import type { UseCase } from "@shared/types/use-case";
import type { VideosRepository } from "@features/videos/domain/repository";
import type { ChaptersRepository } from "../domain/repository";
import type {
  GetVideoChaptersInputDTO,
  GetVideoChaptersOutputDTO,
} from "./dtos/get-video-chapters.dto";
import { toChapterOutputDTO } from "./dtos/chapter.mapper";

type GetVideoChaptersUseCaseDeps = {
  videosRepository: VideosRepository;
  chaptersRepository: ChaptersRepository;
};

export class GetVideoChaptersUseCase implements UseCase<
  GetVideoChaptersInputDTO,
  GetVideoChaptersOutputDTO
> {
  private readonly videosRepository: VideosRepository;
  private readonly chaptersRepository: ChaptersRepository;

  constructor({
    videosRepository,
    chaptersRepository,
  }: GetVideoChaptersUseCaseDeps) {
    this.videosRepository = videosRepository;
    this.chaptersRepository = chaptersRepository;
  }

  async execute({
    videoId,
  }: GetVideoChaptersInputDTO): Promise<GetVideoChaptersOutputDTO> {
    const video = await this.videosRepository.getVideoById(videoId);
    if (!video) {
      throw new EntityNotFoundError("Video");
    }

    const chapters =
      await this.chaptersRepository.getChaptersByVideoId(videoId);
    if (!chapters) {
      throw new EntityNotFoundError("Chapters");
    }

    return toChapterOutputDTO(chapters);
  }
}
