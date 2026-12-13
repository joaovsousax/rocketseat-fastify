import type { FastifyReply, FastifyRequest } from "fastify";
import { EntityNotFoundError } from "@shared/exceptions";
import type { GetVideoChaptersUseCase } from "../../../application/get-video-chapters-use-case";

type VideoParams = { id: string };
type VideoRequest = FastifyRequest<{ Params: VideoParams }>;

type GetVideoChaptersHandlerDeps = {
  getVideoChaptersUseCase: GetVideoChaptersUseCase;
};

export class GetVideoChaptersHandler {
  private readonly getVideoChaptersUseCase: GetVideoChaptersUseCase;

  constructor({ getVideoChaptersUseCase }: GetVideoChaptersHandlerDeps) {
    this.getVideoChaptersUseCase = getVideoChaptersUseCase;
  }

  async handle(request: VideoRequest, reply: FastifyReply) {
    const { id } = request.params;

    try {
      return await this.getVideoChaptersUseCase.execute({ videoId: id });
    } catch (error) {
      if (error instanceof EntityNotFoundError) {
        return reply.status(404).send({ message: error.message });
      }

      throw error;
    }
  }
}
