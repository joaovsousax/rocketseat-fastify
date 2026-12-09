import type { VideosRepository, VideoRow } from "../repository";
import { extractVideoId } from "../youtube";

type CreateVideoUseCaseDeps = {
  videosRepository: VideosRepository;
};

type CreateVideoInput = {
  videoUrl: string;
  userId: string;
};

export class CreateVideoUseCase {
  private readonly videosRepository: VideosRepository;

  constructor({ videosRepository }: CreateVideoUseCaseDeps) {
    this.videosRepository = videosRepository;
  }

  async execute({ videoUrl, userId }: CreateVideoInput): Promise<VideoRow> {
    const videoId = extractVideoId(videoUrl);

    return this.videosRepository.createVideo(videoUrl, videoId, userId);
  }
}
