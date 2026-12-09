import type { FastifyReply, FastifyRequest } from "fastify";
import {
  EntityAlreadyExistsError,
  EntityNotFoundError,
} from "@shared/exceptions";
import type { CreateVideoTranscriptionUseCase } from "../../../application/create-video-transcription-use-case";

type VideoParams = { id: string };
type VideoRequest = FastifyRequest<{ Params: VideoParams }>;

type CreateVideoTranscriptionHandlerDeps = {
  createVideoTranscriptionUseCase: CreateVideoTranscriptionUseCase;
};

export class CreateVideoTranscriptionHandler {
  private readonly createVideoTranscriptionUseCase: CreateVideoTranscriptionUseCase;

  constructor({
    createVideoTranscriptionUseCase,
  }: CreateVideoTranscriptionHandlerDeps) {
    this.createVideoTranscriptionUseCase = createVideoTranscriptionUseCase;
  }

  async handle(request: VideoRequest, reply: FastifyReply) {
    const { id } = request.params;

    try {
      const transcription =
        await this.createVideoTranscriptionUseCase.execute({ videoId: id });

      return reply.status(201).send(transcription);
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
