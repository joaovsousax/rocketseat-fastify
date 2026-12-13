import { z } from "zod";

export const videoTranscriptionSchema = z.object({
  id: z.string().meta({
    description: "Unique identifier of the transcription.",
  }),
  videoId: z.string().meta({
    description: "Identifier of the transcribed video.",
  }),
  content: z.string().meta({
    description: "Transcription content in Brazilian Portuguese.",
    examples: ["Olá, bem-vindo ao vídeo."],
  }),
  createdAt: z.date().meta({
    description: "Creation date and time (ISO 8601).",
  }),
  updatedAt: z.date().meta({
    description: "Last update date and time (ISO 8601).",
  }),
});

export const videoTranscriptionResponseSchema = videoTranscriptionSchema.meta({
  description: "Transcription generated for a video.",
});

export const conflictResponseSchema = z
  .object({
    message: z.literal("Video already has a transcription.").meta({
      description: "Error message.",
    }),
  })
  .meta({
    description: "Returned when the video already has an active transcription.",
  });
