import { and, eq, isNull } from "drizzle-orm";
import type { Database } from "@shared/db/index";
import { Transcription } from "../../domain/transcription";
import type { TranscriptionsRepository } from "../../domain/repository";
import { videoTranscriptions } from "./tables";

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
  ): Promise<Transcription | undefined> {
    const [row] = await this.db
      .select()
      .from(videoTranscriptions)
      .where(activeTranscription(videoId))
      .limit(1);

    return row ? Transcription.toEntity(row) : undefined;
  }

  async createTranscription(transcription: Transcription): Promise<Transcription> {
    const [row] = await this.db
      .insert(videoTranscriptions)
      .values({
        id: transcription.id,
        videoId: transcription.videoId,
        content: transcription.content,
        createdAt: transcription.createdAt,
        updatedAt: transcription.updatedAt,
      })
      .returning();

    return Transcription.toEntity(row!);
  }

  /** Soft delete: mantém o histórico e libera o vídeo para uma nova transcrição. */
  async deleteTranscription(
    videoId: string,
  ): Promise<Transcription | undefined> {
    const now = new Date();

    const [row] = await this.db
      .update(videoTranscriptions)
      .set({ deletedAt: now, updatedAt: now })
      .where(activeTranscription(videoId))
      .returning();

    return row ? Transcription.toEntity(row) : undefined;
  }
}
