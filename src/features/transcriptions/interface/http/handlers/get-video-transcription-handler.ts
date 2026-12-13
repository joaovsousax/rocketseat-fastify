import type { FastifyReply, FastifyRequest } from "fastify";
import { EntityNotFoundError } from "@shared/exceptions";
import type { GetVideoTranscriptionUseCase } from "../../../application/get-video-transcription-use-case";

type VideoParams = { id: string };
type VideoRequest = FastifyRequest<{ Params: VideoParams }>;

type GetVideoTranscriptionHandlerDeps = {
  getVideoTranscriptionUseCase: GetVideoTranscriptionUseCase;
};

export class GetVideoTranscriptionHandler {
  private readonly getVideoTranscriptionUseCase: GetVideoTranscriptionUseCase;

  constructor({ getVideoTranscriptionUseCase }: GetVideoTranscriptionHandlerDeps) {
    this.getVideoTranscriptionUseCase = getVideoTranscriptionUseCase;
  }

  async handle(request: VideoRequest, reply: FastifyReply) {
    const { id } = request.params;

    try {
      return await this.getVideoTranscriptionUseCase.execute({ videoId: id });
    } catch (error) {
      if (error instanceof EntityNotFoundError) {
        return reply.status(404).send({ message: error.message });
      }

      throw error;
    }
  }
}
