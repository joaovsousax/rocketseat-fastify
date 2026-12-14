import type { User } from "./user";
import type { RefreshToken } from "./refresh-token";

export interface UsersRepository {
  createUser(user: User): Promise<User>;
  findByEmail(email: string): Promise<User | undefined>;
  findById(id: string): Promise<User | undefined>;
}

export interface RefreshTokensRepository {
  createRefreshToken(refreshToken: RefreshToken): Promise<RefreshToken>;
  findByToken(token: string): Promise<RefreshToken | undefined>;
  revokeRefreshToken(token: string): Promise<RefreshToken | undefined>;
  revokeAllUserRefreshTokens(userId: string): Promise<void>;
}

export type { User, RefreshToken };