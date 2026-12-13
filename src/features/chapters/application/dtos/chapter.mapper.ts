import type { Chapter } from "../../domain/chapter";

export type ChapterOutputDTO = {
  id: string;
  videoId: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
};

export function toChapterOutputDTO(chapter: Chapter): ChapterOutputDTO {
  return {
    id: chapter.id,
    videoId: chapter.videoId,
    content: chapter.content,
    createdAt: chapter.createdAt,
    updatedAt: chapter.updatedAt,
  };
}
