import type { FastifyReply, FastifyRequest } from "fastify";
import type { LogoutUseCase } from "@features/auth/application/logout-use-case";

export class LogoutHandler {
  private readonly logoutUseCase: LogoutUseCase;

  constructor({ logoutUseCase }: { logoutUseCase: LogoutUseCase }) {
    this.logoutUseCase = logoutUseCase;
  }

  async handle(
    request: FastifyRequest<{ Body: { refreshToken?: string } }>,
    reply: FastifyReply,
  ): Promise<void> {
    const accessToken = request.headers.authorization?.replace("Bearer ", "") ?? "";
    const { refreshToken } = request.body;

    const result = await this.logoutUseCase.execute({ accessToken, refreshToken });

    return reply.status(200).send(result);
  }
}