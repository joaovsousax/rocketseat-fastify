import type { VideoTranscriptionRow } from "./infra/storage/table";

export type TranscriptionProjection = Pick<
  VideoTranscriptionRow,
  "id" | "videoId" | "content" | "createdAt" | "updatedAt"
>;

export interface TranscriptionsRepository {
  getTranscriptionByVideoId(videoId: string): Promise<TranscriptionProjection | undefined>;
  createTranscription(videoId: string, content: string): Promise<TranscriptionProjection>;
  deleteTranscription(videoId: string): Promise<TranscriptionProjection | undefined>;
}

export type { VideoTranscriptionRow };
