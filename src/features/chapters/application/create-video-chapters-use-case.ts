import { EntityAlreadyExistsError, EntityNotFoundError } from "@shared/exceptions";
import { isUniqueViolation } from "@shared/db/errors";
import type { VideosRepository } from "@features/videos/repository";
import type { VideoChapterGenerator } from "../chapter-generator";
import type { ChaptersProjection, ChaptersRepository } from "../repository";

type CreateVideoChaptersUseCaseDeps = {
  videosRepository: VideosRepository;
  chaptersRepository: ChaptersRepository;
  chapterGenerator: VideoChapterGenerator;
};

type CreateVideoChaptersInput = {
  videoId: string;
};

export class CreateVideoChaptersUseCase {
  private readonly videosRepository: VideosRepository;
  private readonly chaptersRepository: ChaptersRepository;
  private readonly chapterGenerator: VideoChapterGenerator;

  constructor({
    videosRepository,
    chaptersRepository,
    chapterGenerator,
  }: CreateVideoChaptersUseCaseDeps) {
    this.videosRepository = videosRepository;
    this.chaptersRepository = chaptersRepository;
    this.chapterGenerator = chapterGenerator;
  }

  async execute({
    videoId,
  }: CreateVideoChaptersInput): Promise<ChaptersProjection> {
    const video = await this.videosRepository.getVideoById(videoId);
    if (!video) {
      throw new EntityNotFoundError("Video");
    }

    const existingChapters =
      await this.chaptersRepository.getChaptersByVideoId(videoId);
    if (existingChapters) {
      throw new EntityAlreadyExistsError("Video already has chapters.");
    }

    const content = await this.chapterGenerator.generate(video.videoUrl);

    try {
      return await this.chaptersRepository.createChapters(videoId, content);
    } catch (error) {
      // A constraint também protege contra duas requisições concorrentes.
      if (isUniqueViolation(error)) {
        throw new EntityAlreadyExistsError("Video already has chapters.");
      }

      throw error;
    }
  }
}
