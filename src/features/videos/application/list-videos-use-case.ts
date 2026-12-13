import type { UseCase } from "@shared/types/use-case";
import type { VideosRepository } from "../domain/repository";
import type { ListVideosOutputDTO } from "./dtos/list-videos.dto";
import { toVideoOutputDTO } from "./dtos/video.mapper";

type ListVideosUseCaseDeps = {
  videosRepository: VideosRepository;
};

export class ListVideosUseCase implements UseCase<void, ListVideosOutputDTO> {
  private readonly videosRepository: VideosRepository;

  constructor({ videosRepository }: ListVideosUseCaseDeps) {
    this.videosRepository = videosRepository;
  }

  async execute(): Promise<ListVideosOutputDTO> {
    const videos = await this.videosRepository.getVideos();

    return videos.map(toVideoOutputDTO);
  }
}
