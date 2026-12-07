import { and, eq, isNull } from "drizzle-orm";
import { nanoid } from "nanoid";
import type { Database } from "@shared/db/index";
import type {
  TranscriptionProjection,
  TranscriptionsRepository,
} from "../../repository";
import { videoTranscriptions } from "./table";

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

export class DrizzleTranscriptionsRepository implements TranscriptionsRepository {
  constructor(private readonly db: Database) {}

  /** Retorna a transcrição ativa de um vídeo, ignorando transcrições excluídas. */
  async getTranscriptionByVideoId(
    videoId: string,
  ): Promise<TranscriptionProjection | undefined> {
    const [transcription] = await this.db
      .select(transcriptionFields)
      .from(videoTranscriptions)
      .where(activeTranscription(videoId))
      .limit(1);

    return transcription;
  }

  async createTranscription(
    videoId: string,
    content: string,
  ): Promise<TranscriptionProjection> {
    const now = new Date();

    const [transcription] = await this.db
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
  async deleteTranscription(
    videoId: string,
  ): Promise<TranscriptionProjection | undefined> {
    const now = new Date();

    const [transcription] = await this.db
      .update(videoTranscriptions)
      .set({ deletedAt: now, updatedAt: now })
      .where(activeTranscription(videoId))
      .returning(transcriptionFields);

    return transcription;
  }
}
