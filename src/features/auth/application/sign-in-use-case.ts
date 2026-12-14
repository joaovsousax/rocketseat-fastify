import type { UsersRepository } from "@features/users/domain/repository";
import { verifyPassword } from "@shared/utils/password";
import jwt from "jsonwebtoken";

type SignInUseCaseDeps = {
  usersRepository: UsersRepository;
};

type SignInInput = {
  email: string;
  password: string;
};

type SignInOutput = {
  token: string;
};

export class SignInUseCase {
  private readonly usersRepository: UsersRepository;

  constructor({ usersRepository }: SignInUseCaseDeps) {
    this.usersRepository = usersRepository;
  }

  async execute(input: SignInInput): Promise<SignInOutput> {
    const user = await this.usersRepository.findByEmail(input.email);

    if (!user) {
      throw new Error("Invalid email or password.");
    }

    const isPasswordValid = await verifyPassword(user.password, input.password);

    if (!isPasswordValid) {
      throw new Error("Invalid email or password.");
    }

    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
      throw new Error("JWT_SECRET is not configured.");
    }

    const token = jwt.sign(
      {
        sub: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
      },
      jwtSecret,
      {
        expiresIn: "7d",
      },
    );

    return {
      token,
    };
  }
}