import type { VideoRow } from "./infra/storage/table";

type BaseVideo = Pick<
  VideoRow,
  "id" | "createdBy" | "createdAt" | "updatedAt"
>;

export type Video = BaseVideo & Pick<VideoRow, "videoUrl" | "videoId">;

export interface VideosRepository {
  createVideo(videoUrl: string, videoId: string, userId: string): Promise<VideoRow>;
  getVideos(): Promise<Video[]>;
  getVideoById(id: string): Promise<Video | undefined>;
}

export type { VideoRow };
