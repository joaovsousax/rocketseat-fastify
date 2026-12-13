import type { FastifyReply, FastifyRequest } from "fastify";
import {
  EntityAlreadyExistsError,
  EntityNotFoundError,
} from "@shared/exceptions";
import type { CreateVideoChaptersUseCase } from "../../../application/create-video-chapters-use-case";

type VideoParams = { id: string };
type VideoRequest = FastifyRequest<{ Params: VideoParams }>;

type CreateVideoChaptersHandlerDeps = {
  createVideoChaptersUseCase: CreateVideoChaptersUseCase;
};

export class CreateVideoChaptersHandler {
  private readonly createVideoChaptersUseCase: CreateVideoChaptersUseCase;

  constructor({ createVideoChaptersUseCase }: CreateVideoChaptersHandlerDeps) {
    this.createVideoChaptersUseCase = createVideoChaptersUseCase;
  }

  async handle(request: VideoRequest, reply: FastifyReply) {
    const { id } = request.params;

    try {
      const chapters = await this.createVideoChaptersUseCase.execute({
        videoId: id,
      });

      return reply.status(201).send(chapters);
    } catch (error) {
      if (error instanceof EntityNotFoundError) {
        return reply.status(404).send({ message: error.message });
      }

      if (error instanceof EntityAlreadyExistsError) {
        return reply.status(409).send({ message: error.message });
      }

      throw error;
    }
  }
}
