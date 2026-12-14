import { and, eq } from "drizzle-orm";
import type { Database } from "@shared/db/index";
import { User } from "../../domain/user";
import { RefreshToken } from "../../domain/refresh-token";
import { Session } from "../../domain/session";
import type { UsersRepository, RefreshTokensRepository, SessionsRepository } from "../../domain/repository";
import { users, refreshTokens, sessions } from "./tables";

export class DrizzleUsersRepository implements UsersRepository {
  constructor(private readonly db: Database) {}

  async createUser(user: User): Promise<User> {
    const [row] = await this.db
      .insert(users)
      .values({
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        password: user.password,
        role: user.role,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        active: user.active,
        deletedAt: user.deletedAt,
      })
      .returning();

    return User.toEntity({
      id: row!.id,
      first_name: row!.firstName,
      last_name: row!.lastName,
      email: row!.email,
      password: row!.password,
      role: row!.role,
      created_at: row!.createdAt,
      updated_at: row!.updatedAt,
      active: row!.active,
      deleted_at: row!.deletedAt,
    });
  }

  async findByEmail(email: string): Promise<User | undefined> {
    const [row] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (!row) {
      return undefined;
    }

    return User.toEntity({
      id: row.id,
      first_name: row.firstName,
      last_name: row.lastName,
      email: row.email,
      password: row.password,
      role: row.role,
      created_at: row.createdAt,
      updated_at: row.updatedAt,
      active: row.active,
      deleted_at: row.deletedAt,
    });
  }

  async findById(id: string): Promise<User | undefined> {
    const [row] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    if (!row) {
      return undefined;
    }

    return User.toEntity({
      id: row.id,
      first_name: row.firstName,
      last_name: row.lastName,
      email: row.email,
      password: row.password,
      role: row.role,
      created_at: row.createdAt,
      updated_at: row.updatedAt,
      active: row.active,
      deleted_at: row.deletedAt,
    });
  }
}

export class DrizzleRefreshTokensRepository implements RefreshTokensRepository {
  constructor(private readonly db: Database) {}

  async createRefreshToken(refreshToken: RefreshToken): Promise<RefreshToken> {
    const [row] = await this.db
      .insert(refreshTokens)
      .values({
        id: refreshToken.id,
        userId: refreshToken.userId,
        token: refreshToken.token,
        expiresAt: refreshToken.expiresAt,
        createdAt: refreshToken.createdAt,
        revokedAt: refreshToken.revokedAt,
      })
      .returning();

    return RefreshToken.toEntity({
      id: row!.id,
      user_id: row!.userId,
      token: row!.token,
      expires_at: row!.expiresAt,
      created_at: row!.createdAt,
      revoked_at: row!.revokedAt,
    });
  }

  async findByToken(token: string): Promise<RefreshToken | undefined> {
    const [row] = await this.db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.token, token))
      .limit(1);

    if (!row) {
      return undefined;
    }

    return RefreshToken.toEntity({
      id: row.id,
      user_id: row.userId,
      token: row.token,
      expires_at: row.expiresAt,
      created_at: row.createdAt,
      revoked_at: row.revokedAt,
    });
  }

  async revokeRefreshToken(token: string): Promise<RefreshToken | undefined> {
    const [row] = await this.db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokens.token, token))
      .returning();

    if (!row) {
      return undefined;
    }

    return RefreshToken.toEntity({
      id: row.id,
      user_id: row.userId,
      token: row.token,
      expires_at: row.expiresAt,
      created_at: row.createdAt,
      revoked_at: row.revokedAt,
    });
  }

  async revokeAllUserRefreshTokens(userId: string): Promise<void> {
    await this.db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(
        and(
          eq(refreshTokens.userId, userId),
          eq(refreshTokens.revokedAt, null),
        ),
      );
  }
}

export class DrizzleSessionsRepository implements SessionsRepository {
  constructor(private readonly db: Database) {}

  async createSession(session: Session): Promise<Session> {
    const [row] = await this.db
      .insert(sessions)
      .values({
        id: session.id,
        userId: session.userId,
        token: session.token,
        expiresAt: session.expiresAt,
        createdAt: session.createdAt,
        revokedAt: session.revokedAt,
      })
      .returning();

    return Session.toEntity({
      id: row!.id,
      user_id: row!.userId,
      token: row!.token,
      expires_at: row!.expiresAt,
      created_at: row!.createdAt,
      revoked_at: row!.revokedAt,
    });
  }

  async findByToken(token: string): Promise<Session | undefined> {
    const [row] = await this.db
      .select()
      .from(sessions)
      .where(eq(sessions.token, token))
      .limit(1);

    if (!row) {
      return undefined;
    }

    return Session.toEntity({
      id: row.id,
      user_id: row.userId,
      token: row.token,
      expires_at: row.expiresAt,
      created_at: row.createdAt,
      revoked_at: row.revokedAt,
    });
  }

  async revokeSession(token: string): Promise<Session | undefined> {
    const [row] = await this.db
      .update(sessions)
      .set({ revokedAt: new Date() })
      .where(eq(sessions.token, token))
      .returning();

    if (!row) {
      return undefined;
    }

    return Session.toEntity({
      id: row.id,
      user_id: row.userId,
      token: row.token,
      expires_at: row.expiresAt,
      created_at: row.createdAt,
      revoked_at: row.revokedAt,
    });
  }

  async revokeAllUserSessions(userId: string): Promise<void> {
    await this.db
      .update(sessions)
      .set({ revokedAt: new Date() })
      .where(
        and(
          eq(sessions.userId, userId),
          eq(sessions.revokedAt, null),
        ),
      );
  }

  async findActiveByUserId(userId: string): Promise<Session | undefined> {
    const [row] = await this.db
      .select()
      .from(sessions)
      .where(
        and(
          eq(sessions.userId, userId),
          eq(sessions.revokedAt, null),
        ),
      )
      .limit(1);

    if (!row) {
      return undefined;
    }

    return Session.toEntity({
      id: row.id,
      user_id: row.userId,
      token: row.token,
      expires_at: row.expiresAt,
      created_at: row.createdAt,
      revoked_at: row.revokedAt,
    });
  }
}