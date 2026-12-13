import { EntityNotFoundError } from "@shared/exceptions";
import type { UseCase } from "@shared/types/use-case";
import type { VideosRepository } from "@features/videos/domain/repository";
import type { ChaptersRepository } from "../domain/repository";
import type { DeleteVideoChaptersInputDTO } from "./dtos/delete-video-chapters.dto";

type DeleteVideoChaptersUseCaseDeps = {
  videosRepository: VideosRepository;
  chaptersRepository: ChaptersRepository;
};

export class DeleteVideoChaptersUseCase implements UseCase<
  DeleteVideoChaptersInputDTO,
  void
> {
  private readonly videosRepository: VideosRepository;
  private readonly chaptersRepository: ChaptersRepository;

  constructor({
    videosRepository,
    chaptersRepository,
  }: DeleteVideoChaptersUseCaseDeps) {
    this.videosRepository = videosRepository;
    this.chaptersRepository = chaptersRepository;
  }

  async execute({ videoId }: DeleteVideoChaptersInputDTO): Promise<void> {
    const video = await this.videosRepository.getVideoById(videoId);
    if (!video) {
      throw new EntityNotFoundError("Video");
    }

    const chapters = await this.chaptersRepository.deleteChapters(videoId);
    if (!chapters) {
      throw new EntityNotFoundError("Chapters");
    }
  }
}
