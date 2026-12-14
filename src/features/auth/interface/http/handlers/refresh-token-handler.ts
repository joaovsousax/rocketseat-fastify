import type { FastifyReply, FastifyRequest } from "fastify";
import type { RefreshTokenUseCase } from "@features/auth/application/refresh-token-use-case";
import { RefreshTokenBody } from "../schemas";

export class RefreshTokenHandler {
  private readonly refreshTokenUseCase: RefreshTokenUseCase;

  constructor({ refreshTokenUseCase }: { refreshTokenUseCase: RefreshTokenUseCase }) {
    this.refreshTokenUseCase = refreshTokenUseCase;
  }

  async handle(
    request: FastifyRequest<{ Body: RefreshTokenBody }>,
    reply: FastifyReply,
  ): Promise<void> {
    const { refreshToken } = request.body;

    const result = await this.refreshTokenUseCase.execute({ refreshToken });

    return reply.status(200).send(result);
  }
}