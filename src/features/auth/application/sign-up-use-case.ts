import type { UsersRepository } from "@features/users/domain/repository";
import { User } from "@features/users/domain/user";

type SignUpUseCaseDeps = {
  usersRepository: UsersRepository;
};

type SignUpInput = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
};

type SignUpOutput = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
  active: boolean;
};

export class SignUpUseCase {
  private readonly usersRepository: UsersRepository;

  constructor({ usersRepository }: SignUpUseCaseDeps) {
    this.usersRepository = usersRepository;
  }

  async execute(input: SignUpInput): Promise<SignUpOutput> {
    const existingUser = await this.usersRepository.findByEmail(input.email);

    if (existingUser) {
      throw new Error("Email already registered.");
    }

    const user = User.create({
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email,
      password: input.password,
    });

    await this.usersRepository.createUser(user);

    return {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      active: user.active,
    };
  }
}