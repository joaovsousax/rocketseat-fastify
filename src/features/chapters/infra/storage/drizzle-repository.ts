import { and, eq, isNull } from "drizzle-orm";
import type { Database } from "@shared/db/index";
import { Chapter } from "../../domain/chapter";
import type { ChaptersRepository } from "../../domain/repository";
import { videoChapters } from "./tables";

function activeChapters(videoId: string) {
  return and(
    eq(videoChapters.videoId, videoId),
    isNull(videoChapters.deletedAt),
  );
}

export class DrizzleChaptersRepository implements ChaptersRepository {
  constructor(private readonly db: Database) {}

  /** Retorna os capítulos ativos de um vídeo, ignorando capítulos excluídos. */
  async getChaptersByVideoId(
    videoId: string,
  ): Promise<Chapter | undefined> {
    const [row] = await this.db
      .select()
      .from(videoChapters)
      .where(activeChapters(videoId))
      .limit(1);

    return row ? Chapter.toEntity(row) : undefined;
  }

  async createChapters(chapter: Chapter): Promise<Chapter> {
    const [row] = await this.db
      .insert(videoChapters)
      .values({
        id: chapter.id,
        videoId: chapter.videoId,
        content: chapter.content,
        createdAt: chapter.createdAt,
        updatedAt: chapter.updatedAt,
      })
      .returning();

    return Chapter.toEntity(row!);
  }

  /** Soft delete: mantém o histórico e libera o vídeo para novos capítulos. */
  async deleteChapters(
    videoId: string,
  ): Promise<Chapter | undefined> {
    const now = new Date();

    const [row] = await this.db
      .update(videoChapters)
      .set({ deletedAt: now, updatedAt: now })
      .where(activeChapters(videoId))
      .returning();

    return row ? Chapter.toEntity(row) : undefined;
  }
}
