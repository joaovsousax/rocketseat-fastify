import type { User } from "./user";
import type { RefreshToken } from "./refresh-token";
import type { Session } from "./session";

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

export interface SessionsRepository {
  createSession(session: Session): Promise<Session>;
  findByToken(token: string): Promise<Session | undefined>;
  revokeSession(token: string): Promise<Session | undefined>;
  revokeAllUserSessions(userId: string): Promise<void>;
  findActiveByUserId(userId: string): Promise<Session | undefined>;
}

export type { User, RefreshToken, Session };