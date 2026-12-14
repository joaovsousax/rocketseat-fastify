import { nanoid } from "nanoid";

export type UserRole = "user" | "admin";

export class User {
  private constructor(
    public readonly id: string,
    public readonly firstName: string,
    public readonly lastName: string,
    public readonly email: string,
    public readonly password: string,
    public readonly role: UserRole,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly active: boolean,
    public readonly deletedAt: Date | null,
  ) {}

  static create(params: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    role?: UserRole;
  }): User {
    const now = new Date();
    return new User(
      nanoid(),
      params.firstName,
      params.lastName,
      params.email,
      params.password,
      params.role ?? "user",
      now,
      now,
      true,
      null,
    );
  }

  static toEntity(row: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    password: string;
    role: UserRole;
    created_at: Date;
    updated_at: Date;
    active: boolean;
    deleted_at: Date | null;
  }): User {
    return new User(
      row.id,
      row.first_name,
      row.last_name,
      row.email,
      row.password,
      row.role,
      row.created_at,
      row.updated_at,
      row.active,
      row.deleted_at,
    );
  }
}