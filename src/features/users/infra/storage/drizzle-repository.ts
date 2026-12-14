import { and, eq } from "drizzle-orm";
import type { Database } from "@shared/db/index";
import { User } from "../../domain/user";
import { RefreshToken } from "../../domain/refresh-token";
import type { UsersRepository, RefreshTokensRepository } from "../../domain/repository";
import { users, refreshTokens } from "./tables";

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