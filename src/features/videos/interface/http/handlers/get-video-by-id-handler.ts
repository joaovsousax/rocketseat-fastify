import type { FastifyReply, FastifyRequest } from "fastify";
import { EntityNotFoundError } from "@shared/exceptions";
import type { GetVideoByIdUseCase } from "../../../application/get-video-by-id-use-case";

type VideoParams = { id: string };
type GetVideoRequest = FastifyRequest<{ Params: VideoParams }>;

type GetVideoByIdHandlerDeps = {
  getVideoByIdUseCase: GetVideoByIdUseCase;
};

export class GetVideoByIdHandler {
  private readonly getVideoByIdUseCase: GetVideoByIdUseCase;

  constructor({ getVideoByIdUseCase }: GetVideoByIdHandlerDeps) {
    this.getVideoByIdUseCase = getVideoByIdUseCase;
  }

  async handle(request: GetVideoRequest, reply: FastifyReply) {
    const { id } = request.params;

    try {
      return await this.getVideoByIdUseCase.execute({ id });
    } catch (error) {
      if (error instanceof EntityNotFoundError) {
        return reply.status(404).send({ message: error.message });
      }

      throw error;
    }
  }
}
