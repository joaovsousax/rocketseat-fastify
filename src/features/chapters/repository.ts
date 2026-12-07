import type { VideoChapterRow } from "./infra/storage/table";

export type ChaptersProjection = Pick<
  VideoChapterRow,
  "id" | "videoId" | "content" | "createdAt" | "updatedAt"
>;

export interface ChaptersRepository {
  getChaptersByVideoId(videoId: string): Promise<ChaptersProjection | undefined>;
  createChapters(videoId: string, content: string): Promise<ChaptersProjection>;
  deleteChapters(videoId: string): Promise<ChaptersProjection | undefined>;
}

export type { VideoChapterRow };
