import { nanoid } from "nanoid";

export class RefreshToken {
  private constructor(
    public readonly id: string,
    public readonly userId: string,
    public readonly token: string,
    public readonly expiresAt: Date,
    public readonly createdAt: Date,
    public readonly revokedAt: Date | null,
  ) {}

  static create(params: {
    userId: string;
    token: string;
    expiresAt: Date;
  }): RefreshToken {
    const now = new Date();
    return new RefreshToken(
      nanoid(),
      params.userId,
      params.token,
      params.expiresAt,
      now,
      null,
    );
  }

  static toEntity(row: {
    id: string;
    user_id: string;
    token: string;
    expires_at: Date;
    created_at: Date;
    revoked_at: Date | null;
  }): RefreshToken {
    return new RefreshToken(
      row.id,
      row.user_id,
      row.token,
      row.expires_at,
      row.created_at,
      row.revoked_at,
    );
  }

  isRevoked(): boolean {
    return this.revokedAt !== null;
  }

  isExpired(): boolean {
    return new Date() > this.expiresAt;
  }

  isValid(): boolean {
    return !this.isRevoked() && !this.isExpired();
  }

  revoke(): RefreshToken {
    return new RefreshToken(
      this.id,
      this.userId,
      this.token,
      this.expiresAt,
      this.createdAt,
      new Date(),
    );
  }
}