import type { FastifyReply, FastifyRequest } from "fastify";
import type { SignUpUseCase } from "../../../application/sign-up-use-case";
import type { SignUpBody } from "../schemas";

type SignUpRequest = FastifyRequest<{ Body: SignUpBody }>;

type SignUpHandlerDeps = {
  signUpUseCase: SignUpUseCase;
};

export class SignUpHandler {
  private readonly signUpUseCase: SignUpUseCase;

  constructor({ signUpUseCase }: SignUpHandlerDeps) {
    this.signUpUseCase = signUpUseCase;
  }

  async handle(request: SignUpRequest, reply: FastifyReply) {
    const { firstName, lastName, email, password, role } = request.body;

    const user = await this.signUpUseCase.execute({
      firstName,
      lastName,
      email,
      password,
      role,
    });

    return reply.status(201).send(user);
  }
}