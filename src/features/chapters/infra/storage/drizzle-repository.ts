import { and, eq, isNull } from "drizzle-orm";
import { nanoid } from "nanoid";
import type { Database } from "@shared/db/index";
import type {
  ChaptersProjection,
  ChaptersRepository,
} from "../../repository";
import { videoChapters } from "./table";

const chaptersFields = {
  id: videoChapters.id,
  videoId: videoChapters.videoId,
  content: videoChapters.content,
  createdAt: videoChapters.createdAt,
  updatedAt: videoChapters.updatedAt,
};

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
  ): Promise<ChaptersProjection | undefined> {
    const [chapters] = await this.db
      .select(chaptersFields)
      .from(videoChapters)
      .where(activeChapters(videoId))
      .limit(1);

    return chapters;
  }

  async createChapters(
    videoId: string,
    content: string,
  ): Promise<ChaptersProjection> {
    const now = new Date();

    const [created] = await this.db
      .insert(videoChapters)
      .values({
        id: nanoid(),
        videoId,
        content,
        createdAt: now,
        updatedAt: now,
      })
      .returning(chaptersFields);

    return created!;
  }

  /** Soft delete: mantém o histórico e libera o vídeo para novos capítulos. */
  async deleteChapters(
    videoId: string,
  ): Promise<ChaptersProjection | undefined> {
    const now = new Date();

    const [chapters] = await this.db
      .update(videoChapters)
      .set({ deletedAt: now, updatedAt: now })
      .where(activeChapters(videoId))
      .returning(chaptersFields);

    return chapters;
  }
}
