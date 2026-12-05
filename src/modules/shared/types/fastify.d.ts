import "fastify";
import type { VideoChapterGenerator } from "@features/chapters/chapter-generator";
import type { VideoTranscriber } from "@features/transcriptions/transcriber";

export interface UserPayload {
  id: string;
  name: string;
  email: string;
}

declare module "fastify" {
  interface FastifyInstance {
    transcriber: VideoTranscriber;
    chapterGenerator: VideoChapterGenerator;
  }

  interface FastifyRequest {
    user: UserPayload;
  }
}
