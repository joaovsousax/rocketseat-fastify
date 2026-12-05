import "fastify";
import type { VideoChapterGenerator } from "../ai/chapter-generator";
import type { VideoTranscriber } from "../ai/transcriber";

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
