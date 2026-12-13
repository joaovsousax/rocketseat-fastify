import type { Chapter } from "./chapter";

export interface ChaptersRepository {
  getChaptersByVideoId(videoId: string): Promise<Chapter | undefined>;
  createChapters(chapter: Chapter): Promise<Chapter>;
  deleteChapters(videoId: string): Promise<Chapter | undefined>;
}

export type { Chapter };
