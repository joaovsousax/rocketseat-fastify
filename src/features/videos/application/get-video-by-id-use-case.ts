import { EntityNotFoundError } from "@shared/exceptions";
import type { Video, VideosRepository } from "../repository";

type GetVideoByIdUseCaseDeps = {
  videosRepository: VideosRepository;
};

type GetVideoByIdInput = {
  id: string;
};

export class GetVideoByIdUseCase {
  private readonly videosRepository: VideosRepository;

  constructor({ videosRepository }: GetVideoByIdUseCaseDeps) {
    this.videosRepository = videosRepository;
  }

  async execute({ id }: GetVideoByIdInput): Promise<Video> {
    const video = await this.videosRepository.getVideoById(id);

    if (!video) {
      throw new EntityNotFoundError("Video");
    }

    return video;
  }
}
