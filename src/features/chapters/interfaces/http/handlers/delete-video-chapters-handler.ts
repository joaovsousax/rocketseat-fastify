import type { FastifyReply, FastifyRequest } from "fastify";
import { EntityNotFoundError } from "@shared/exceptions";
import type { DeleteVideoChaptersUseCase } from "../../../application/delete-video-chapters-use-case";

type VideoParams = { id: string };
type VideoRequest = FastifyRequest<{ Params: VideoParams }>;

type DeleteVideoChaptersHandlerDeps = {
  deleteVideoChaptersUseCase: DeleteVideoChaptersUseCase;
};

export class DeleteVideoChaptersHandler {
  private readonly deleteVideoChaptersUseCase: DeleteVideoChaptersUseCase;

  constructor({ deleteVideoChaptersUseCase }: DeleteVideoChaptersHandlerDeps) {
    this.deleteVideoChaptersUseCase = deleteVideoChaptersUseCase;
  }

  async handle(request: VideoRequest, reply: FastifyReply) {
    const { id } = request.params;

    try {
      await this.deleteVideoChaptersUseCase.execute({ videoId: id });

      return reply.status(204).send(null);
    } catch (error) {
      if (error instanceof EntityNotFoundError) {
        return reply.status(404).send({ message: error.message });
      }

      throw error;
    }
  }
}
