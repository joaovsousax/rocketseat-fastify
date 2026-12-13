import {
  EntityAlreadyExistsError,
  EntityNotFoundError,
} from "@shared/exceptions";
import { isUniqueViolation } from "@shared/db/errors";
import type { UseCase } from "@shared/types/use-case";
import type { VideosRepository } from "@features/videos/domain/repository";
import type { VideoChapterGenerator } from "../infra/ia/chapter-generator";
import { Chapter } from "../domain/chapter";
import type { ChaptersRepository } from "../domain/repository";
import type {
  CreateVideoChaptersInputDTO,
  CreateVideoChaptersOutputDTO,
} from "./dtos/create-video-chapters.dto";
import { toChapterOutputDTO } from "./dtos/chapter.mapper";

type CreateVideoChaptersUseCaseDeps = {
  videosRepository: VideosRepository;
  chaptersRepository: ChaptersRepository;
  chapterGenerator: VideoChapterGenerator;
};

export class CreateVideoChaptersUseCase implements UseCase<
  CreateVideoChaptersInputDTO,
  CreateVideoChaptersOutputDTO
> {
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
  }: CreateVideoChaptersInputDTO): Promise<CreateVideoChaptersOutputDTO> {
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
    const chapter = Chapter.create({ videoId, content });

    try {
      const created = await this.chaptersRepository.createChapters(chapter);
      return toChapterOutputDTO(created);
    } catch (error) {
      // A constraint também protege contra duas requisições concorrentes.
      if (isUniqueViolation(error)) {
        throw new EntityAlreadyExistsError("Video already has chapters.");
      }

      throw error;
    }
  }
}
