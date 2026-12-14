import type { FastifyReply, FastifyRequest } from "fastify";
import type { SignInUseCase } from "../../../application/sign-in-use-case";
import type { SignInBody } from "../schemas";

type SignInRequest = FastifyRequest<{ Body: SignInBody }>;

type SignInHandlerDeps = {
  signInUseCase: SignInUseCase;
};

export class SignInHandler {
  private readonly signInUseCase: SignInUseCase;

  constructor({ signInUseCase }: SignInHandlerDeps) {
    this.signInUseCase = signInUseCase;
  }

  async handle(request: SignInRequest, reply: FastifyReply) {
    const { email, password } = request.body;

    const user = await this.signInUseCase.execute({
      email,
      password,
    });

    return reply.status(200).send(user);
  }
}