import type { Video } from "./video";

export interface VideosRepository {
  createVideo(video: Video): Promise<Video>;
  getVideos(): Promise<Video[]>;
  getVideoById(id: string): Promise<Video | undefined>;
}

export type { Video };
