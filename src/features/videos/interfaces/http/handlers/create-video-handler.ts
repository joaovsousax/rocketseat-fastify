import type { FastifyReply, FastifyRequest } from "fastify";
import type { CreateVideoUseCase } from "../../../application/create-video-use-case";
import type { CreateVideoBody } from "../../../schema";

type CreateVideoRequest = FastifyRequest<{ Body: CreateVideoBody }>;

type CreateVideoHandlerDeps = {
  createVideoUseCase: CreateVideoUseCase;
};

export class CreateVideoHandler {
  private readonly createVideoUseCase: CreateVideoUseCase;

  constructor({ createVideoUseCase }: CreateVideoHandlerDeps) {
    this.createVideoUseCase = createVideoUseCase;
  }

  async handle(request: CreateVideoRequest, reply: FastifyReply) {
    const { url } = request.body;

    const video = await this.createVideoUseCase.execute({
      videoUrl: url,
      userId: request.user.id,
    });

    return reply.status(201).send({
      id: video.id,
      createdBy: video.createdBy,
      createdAt: video.createdAt,
      updatedAt: video.updatedAt,
      videoUrl: video.videoUrl,
      videoId: video.videoId,
    });
  }
}
