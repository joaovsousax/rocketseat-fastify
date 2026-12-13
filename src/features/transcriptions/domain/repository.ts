import type { Transcription } from "./transcription";

export interface TranscriptionsRepository {
  getTranscriptionByVideoId(videoId: string): Promise<Transcription | undefined>;
  createTranscription(transcription: Transcription): Promise<Transcription>;
  deleteTranscription(videoId: string): Promise<Transcription | undefined>;
}

export type { Transcription };
