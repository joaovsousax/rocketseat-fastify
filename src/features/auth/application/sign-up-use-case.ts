import type { UsersRepository } from "@features/users/domain/repository";
import { User, type UserRole } from "@features/users/domain/user";
import { hashPassword } from "@shared/utils/password";
import { EntityAlreadyExistsError } from "@shared/exceptions";

type SignUpUseCaseDeps = {
  usersRepository: UsersRepository;
};

type SignUpInput = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  role?: UserRole;
};

type SignUpOutput = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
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
      throw new EntityAlreadyExistsError("Email already registered.");
    }

    const passwordHash = await hashPassword(input.password);

    const user = User.create({
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email,
      password: passwordHash,
      role: input.role,
    });

    await this.usersRepository.createUser(user);

    return {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      active: user.active,
    };
  }
}