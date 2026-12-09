import { EntityNotFoundError } from "@shared/exceptions";
import type { VideosRepository } from "@features/videos/repository";
import type { ChaptersProjection, ChaptersRepository } from "../repository";

type GetVideoChaptersUseCaseDeps = {
  videosRepository: VideosRepository;
  chaptersRepository: ChaptersRepository;
};

type GetVideoChaptersInput = {
  videoId: string;
};

export class GetVideoChaptersUseCase {
  private readonly videosRepository: VideosRepository;
  private readonly chaptersRepository: ChaptersRepository;

  constructor({
    videosRepository,
    chaptersRepository,
  }: GetVideoChaptersUseCaseDeps) {
    this.videosRepository = videosRepository;
    this.chaptersRepository = chaptersRepository;
  }

  async execute({ videoId }: GetVideoChaptersInput): Promise<ChaptersProjection> {
    const video = await this.videosRepository.getVideoById(videoId);
    if (!video) {
      throw new EntityNotFoundError("Video");
    }

    const chapters = await this.chaptersRepository.getChaptersByVideoId(videoId);
    if (!chapters) {
      throw new EntityNotFoundError("Chapters");
    }

    return chapters;
  }
}
