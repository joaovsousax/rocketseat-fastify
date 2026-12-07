import { DrizzleQueryError } from "drizzle-orm";
import type { FastifyReply, FastifyRequest } from "fastify";
import type { VideosRepository } from "@features/videos/repository";
import type { ChaptersRepository } from "../../../repository";
import type { VideoChapterGenerator } from "../../../chapter-generator";

const CONFLICT_MESSAGE = "Video already has chapters.";

function isUniqueViolation(error: unknown) {
  if (!(error instanceof DrizzleQueryError)) {
    return false;
  }

  const cause = error.cause as { code?: string } | undefined;
  return cause?.code === "23505";
}

type VideoParams = { id: string };
type VideoRequest = FastifyRequest<{ Params: VideoParams }>;

type CreateVideoChaptersHandlerDeps = {
  videosRepository: VideosRepository;
  chaptersRepository: ChaptersRepository;
  chapterGenerator: VideoChapterGenerator;
};

export class CreateVideoChaptersHandler {
  private readonly videosRepository: VideosRepository;
  private readonly chaptersRepository: ChaptersRepository;
  private readonly chapterGenerator: VideoChapterGenerator;

  constructor({
    videosRepository,
    chaptersRepository,
    chapterGenerator,
  }: CreateVideoChaptersHandlerDeps) {
    this.videosRepository = videosRepository;
    this.chaptersRepository = chaptersRepository;
    this.chapterGenerator = chapterGenerator;
  }

  async handle(request: VideoRequest, reply: FastifyReply) {
    const { id } = request.params;

    const video = await this.videosRepository.getVideoById(id);
    if (!video) {
      return reply.status(404).send({ message: "Video not found." });
    }

    const existingChapters =
      await this.chaptersRepository.getChaptersByVideoId(id);
    if (existingChapters) {
      return reply.status(409).send({ message: CONFLICT_MESSAGE });
    }

    const chapters = await this.chapterGenerator.generate(video.videoUrl);

    try {
      const createdChapters = await this.chaptersRepository.createChapters(
        id,
        chapters,
      );
      return reply.status(201).send(createdChapters);
    } catch (error) {
      // A constraint também protege contra duas requisições concorrentes.
      if (isUniqueViolation(error)) {
        return reply.status(409).send({ message: CONFLICT_MESSAGE });
      }

      throw error;
    }
  }
}
