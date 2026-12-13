import type { FastifyReply, FastifyRequest } from "fastify";
import { EntityNotFoundError } from "@shared/exceptions";
import type { DeleteVideoTranscriptionUseCase } from "../../../application/delete-video-transcription-use-case";

type VideoParams = { id: string };
type VideoRequest = FastifyRequest<{ Params: VideoParams }>;

type DeleteVideoTranscriptionHandlerDeps = {
  deleteVideoTranscriptionUseCase: DeleteVideoTranscriptionUseCase;
};

export class DeleteVideoTranscriptionHandler {
  private readonly deleteVideoTranscriptionUseCase: DeleteVideoTranscriptionUseCase;

  constructor({
    deleteVideoTranscriptionUseCase,
  }: DeleteVideoTranscriptionHandlerDeps) {
    this.deleteVideoTranscriptionUseCase = deleteVideoTranscriptionUseCase;
  }

  async handle(request: VideoRequest, reply: FastifyReply) {
    const { id } = request.params;

    try {
      await this.deleteVideoTranscriptionUseCase.execute({ videoId: id });

      return reply.status(204).send(null);
    } catch (error) {
      if (error instanceof EntityNotFoundError) {
        return reply.status(404).send({ message: error.message });
      }

      throw error;
    }
  }
}
