import { and, eq, isNull } from "drizzle-orm";
import { nanoid } from "nanoid";
import { db } from "@shared/db/index";
import { videoChapters, type VideoChapterRow } from "./table";

type ChaptersProjection = Pick<
  VideoChapterRow,
  "id" | "videoId" | "content" | "createdAt" | "updatedAt"
>;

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

/** Retorna os capítulos ativos de um vídeo, ignorando capítulos excluídos. */
export async function getChaptersByVideoId(
  videoId: string,
): Promise<ChaptersProjection | undefined> {
  const [chapters] = await db
    .select(chaptersFields)
    .from(videoChapters)
    .where(activeChapters(videoId))
    .limit(1);

  return chapters;
}

export async function createChapters(
  videoId: string,
  content: string,
): Promise<ChaptersProjection> {
  const now = new Date();

  const [created] = await db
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
export async function deleteChapters(
  videoId: string,
): Promise<ChaptersProjection | undefined> {
  const now = new Date();

  const [chapters] = await db
    .update(videoChapters)
    .set({ deletedAt: now, updatedAt: now })
    .where(activeChapters(videoId))
    .returning(chaptersFields);

  return chapters;
}
