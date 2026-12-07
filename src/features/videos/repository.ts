import type { VideoRow } from "./infra/storage/table";

type BaseVideo = Pick<
  VideoRow,
  "id" | "createdBy" | "createdAt" | "updatedAt"
>;

export type LegacyVideo = BaseVideo &
  Pick<VideoRow, "youtubeUrl" | "youtubeId">;

export type Video = BaseVideo & Pick<VideoRow, "videoUrl" | "videoId">;

export interface VideosRepository {
  createVideo(videoUrl: string, videoId: string, userId: string): Promise<VideoRow>;
  getLegacyVideos(): Promise<LegacyVideo[]>;
  getVideos(): Promise<Video[]>;
  getLegacyVideoById(id: string): Promise<LegacyVideo | undefined>;
  getVideoById(id: string): Promise<Video | undefined>;
}

export type { VideoRow };
