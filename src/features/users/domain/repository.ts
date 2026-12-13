import type { User } from "./user";

export interface UsersRepository {
  createUser(user: User): Promise<User>;
  findByEmail(email: string): Promise<User | undefined>;
}

export type { User };