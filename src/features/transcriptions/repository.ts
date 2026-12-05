import { and, eq, isNull } from "drizzle-orm";
import { nanoid } from "nanoid";
import { db } from "@shared/db/index";
import {
  videoTranscriptions,
  type VideoTranscriptionRow,
} from "./table";

type TranscriptionProjection = Pick<
  VideoTranscriptionRow,
  "id" | "videoId" | "content" | "createdAt" | "updatedAt"
>;

const transcriptionFields = {
  id: videoTranscriptions.id,
  videoId: videoTranscriptions.videoId,
  content: videoTranscriptions.content,
  createdAt: videoTranscriptions.createdAt,
  updatedAt: videoTranscriptions.updatedAt,
};

function activeTranscription(videoId: string) {
  return and(
    eq(videoTranscriptions.videoId, videoId),
    isNull(videoTranscriptions.deletedAt),
  );
}

/** Retorna a transcrição ativa de um vídeo, ignorando transcrições excluídas. */
export async function getTranscriptionByVideoId(
  videoId: string,
): Promise<TranscriptionProjection | undefined> {
  const [transcription] = await db
    .select(transcriptionFields)
    .from(videoTranscriptions)
    .where(activeTranscription(videoId))
    .limit(1);

  return transcription;
}

export async function createTranscription(
  videoId: string,
  content: string,
): Promise<TranscriptionProjection> {
  const now = new Date();

  const [transcription] = await db
    .insert(videoTranscriptions)
    .values({
      id: nanoid(),
      videoId,
      content,
      createdAt: now,
      updatedAt: now,
    })
    .returning(transcriptionFields);

  return transcription!;
}

/** Soft delete: mantém o histórico e libera o vídeo para uma nova transcrição. */
export async function deleteTranscription(
  videoId: string,
): Promise<TranscriptionProjection | undefined> {
  const now = new Date();

  const [transcription] = await db
    .update(videoTranscriptions)
    .set({ deletedAt: now, updatedAt: now })
    .where(activeTranscription(videoId))
    .returning(transcriptionFields);

  return transcription;
}
