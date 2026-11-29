import { z } from "zod";

export const createVideoBodySchema = z.object({
  url: z.url().meta({
    description: "URL of the YouTube video to be registered.",
    examples: ["https://www.youtube.com/watch?v=dQw4w9WgXcQ"],
  }),
});

export type CreateVideoBody = z.infer<typeof createVideoBodySchema>;

export const legacyVideoSchema = z.object({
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
  content: z.string().meta({
    description: "Video content.",
  }),
  youtubeUrl: z.url().meta({
    description: "Original YouTube URL.",
  }),
  youtubeId: z.string().meta({
    description: "YouTube video identifier extracted from the URL.",
  }),
});

export const videoSchema = legacyVideoSchema
  .omit({ youtubeUrl: true, youtubeId: true })
  .extend({
    videoUrl: z.url().meta({
      description: "Original video URL.",
    }),
    videoId: z.string().meta({
      description: "Video identifier extracted from the URL.",
    }),
  });

export const listLegacyVideosResponseSchema = z
  .array(legacyVideoSchema)
  .meta({
    description: "Videos ordered by creation date, newest first.",
  });

export const listVideosResponseSchema = z.array(videoSchema).meta({
  description: "Videos ordered by creation date, newest first.",
});

export const createLegacyVideoResponseSchema = legacyVideoSchema.meta({
  description: "Created video (v1 contract).",
});

export const createVideoResponseSchema = videoSchema.meta({
  description: "Created video (v2 contract).",
});

export const videoParamsSchema = z.object({
  id: z.string().min(1).meta({
    description: "Unique identifier of the video.",
  }),
});

export const legacyVideoResponseSchema = legacyVideoSchema.meta({
  description: "A single video (v1 contract).",
});

export const videoResponseSchema = videoSchema.meta({
  description: "A single video (v2 contract).",
});
