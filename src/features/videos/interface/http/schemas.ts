import { z } from "zod";

export const createVideoBodySchema = z.object({
  url: z.url().meta({
    description: "URL of the YouTube video to be registered.",
    examples: ["https://www.youtube.com/watch?v=dQw4w9WgXcQ"],
  }),
});

export type CreateVideoBody = z.infer<typeof createVideoBodySchema>;

export const videoSchema = z.object({
  id: z.string().meta({
    description: "Unique identifier of the video.",
  }),
  createdBy: z.string().meta({
    description: "Identifier of the user who created the video.",
  }),
  createdAt: z.date().meta({
    description: "Creation date and time (ISO 8601).",
  }),
  updatedAt: z.date().meta({
    description: "Last update date and time (ISO 8601).",
  }),
  videoUrl: z.url().meta({
    description: "Original video URL.",
  }),
  videoId: z.string().meta({
    description: "Video identifier extracted from the URL.",
  }),
});

export const listVideosResponseSchema = z.array(videoSchema).meta({
  description: "Videos ordered by creation date, newest first.",
});

export const createVideoResponseSchema = videoSchema.meta({
  description: "Created video.",
});

export const videoParamsSchema = z.object({
  id: z.string().min(1).meta({
    description: "Unique identifier of the video.",
  }),
});

export const videoResponseSchema = videoSchema.meta({
  description: "A single video.",
});
