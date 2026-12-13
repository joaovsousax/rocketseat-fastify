import { eq } from "drizzle-orm";
import type { Database } from "@shared/db/index";
import { User } from "../../domain/user";
import type { UsersRepository } from "../../domain/repository";
import { users } from "./tables";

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
}