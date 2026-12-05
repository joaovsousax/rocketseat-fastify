import { z } from "zod";

export const videoChaptersSchema = z.object({
  id: z.string().meta({
    description: "Unique identifier of the generated chapter list.",
  }),
  videoId: z.string().meta({
    description: "Identifier of the video that owns the chapters.",
  }),
  content: z.string().meta({
    description:
      "Chapters in YouTube-like format, one per line, as `MM:SS Title` or `HH:MM:SS Title`.",
    examples: ["00:00 Introdução\n15:00 Novo tópico\n25:00 Encerramento"],
  }),
  createdAt: z.date().meta({
    description: "Creation date and time (ISO 8601).",
  }),
  updatedAt: z.date().meta({
    description: "Last update date and time (ISO 8601).",
  }),
});

export const videoChaptersResponseSchema = videoChaptersSchema.meta({
  description: "Chapters generated for a video.",
});

export const conflictResponseSchema = z
  .object({
    message: z.literal("Video already has chapters.").meta({
      description: "Error message.",
    }),
  })
  .meta({
    description: "Returned when the video already has active chapters.",
  });
