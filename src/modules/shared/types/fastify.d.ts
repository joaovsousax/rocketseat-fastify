import "fastify";
import type { ChaptersRepository } from "@features/chapters/repository";
import type { VideoChapterGenerator } from "@features/chapters/chapter-generator";
import type { TranscriptionsRepository } from "@features/transcriptions/repository";
import type { VideoTranscriber } from "@features/transcriptions/transcriber";
import type { VideosRepository } from "@features/videos/repository";

export interface UserPayload {
  id: string;
  name: string;
  email: string;
}

declare module "fastify" {
  interface FastifyInstance {
    transcriber: VideoTranscriber;
    chapterGenerator: VideoChapterGenerator;
    videosRepository: VideosRepository;
    transcriptionsRepository: TranscriptionsRepository;
    chaptersRepository: ChaptersRepository;
  }

  interface FastifyRequest {
    user: UserPayload;
  }
}
