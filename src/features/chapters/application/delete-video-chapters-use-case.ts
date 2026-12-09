import { EntityNotFoundError } from "@shared/exceptions";
import type { VideosRepository } from "@features/videos/repository";
import type { ChaptersRepository } from "../repository";

type DeleteVideoChaptersUseCaseDeps = {
  videosRepository: VideosRepository;
  chaptersRepository: ChaptersRepository;
};

type DeleteVideoChaptersInput = {
  videoId: string;
};

export class DeleteVideoChaptersUseCase {
  private readonly videosRepository: VideosRepository;
  private readonly chaptersRepository: ChaptersRepository;

  constructor({
    videosRepository,
    chaptersRepository,
  }: DeleteVideoChaptersUseCaseDeps) {
    this.videosRepository = videosRepository;
    this.chaptersRepository = chaptersRepository;
  }

  async execute({ videoId }: DeleteVideoChaptersInput): Promise<void> {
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
