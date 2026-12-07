import type { VideosRepository } from "../../../repository";

export class ListVideosHandler {
  constructor(private readonly videosRepository: VideosRepository) {}

  async handle() {
    return this.videosRepository.getVideos();
  }
}
