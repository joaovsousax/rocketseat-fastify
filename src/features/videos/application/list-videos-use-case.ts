import type { Video, VideosRepository } from "../repository";

type ListVideosUseCaseDeps = {
  videosRepository: VideosRepository;
};

export class ListVideosUseCase {
  private readonly videosRepository: VideosRepository;

  constructor({ videosRepository }: ListVideosUseCaseDeps) {
    this.videosRepository = videosRepository;
  }

  async execute(): Promise<Video[]> {
    return this.videosRepository.getVideos();
  }
}
