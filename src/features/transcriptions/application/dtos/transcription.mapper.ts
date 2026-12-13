import type { Transcription } from "../../domain/transcription";

export type TranscriptionOutputDTO = {
  id: string;
  videoId: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
};

export function toTranscriptionOutputDTO(
  transcription: Transcription,
): TranscriptionOutputDTO {
  return {
    id: transcription.id,
    videoId: transcription.videoId,
    content: transcription.content,
    createdAt: transcription.createdAt,
    updatedAt: transcription.updatedAt,
  };
}
