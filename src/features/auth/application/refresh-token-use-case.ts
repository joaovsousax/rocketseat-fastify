import type { RefreshTokensRepository, UsersRepository } from "@features/users/domain/repository";
import { RefreshToken } from "@features/users/domain/refresh-token";
import jwt from "jsonwebtoken";

type RefreshTokenUseCaseDeps = {
  refreshTokensRepository: RefreshTokensRepository;
  usersRepository: UsersRepository;
};

type RefreshTokenInput = {
  refreshToken: string;
};

type RefreshTokenOutput = {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresIn: number; // in seconds
};

const ACCESS_TOKEN_EXPIRES_IN = "15m";
const REFRESH_TOKEN_EXPIRES_IN_DAYS = 7;

export class RefreshTokenUseCase {
  private readonly refreshTokensRepository: RefreshTokensRepository;
  private readonly usersRepository: UsersRepository;

  constructor({ refreshTokensRepository, usersRepository }: RefreshTokenUseCaseDeps) {
    this.refreshTokensRepository = refreshTokensRepository;
    this.usersRepository = usersRepository;
  }

  async execute(input: RefreshTokenInput): Promise<RefreshTokenOutput> {
    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
      throw new Error("JWT_SECRET is not configured.");
    }

    // Verify the refresh token signature and expiration
    let decoded: { sub: string; type: string };
    try {
      decoded = jwt.verify(input.refreshToken, jwtSecret) as { sub: string; type: string };
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        throw new Error("Refresh token expired. Please sign in again.");
      }
      throw new Error("Invalid refresh token.");
    }

    // Ensure it's a refresh token
    if (decoded.type !== "refresh") {
      throw new Error("Invalid token type.");
    }

    // Find the refresh token in database
    const storedRefreshToken = await this.refreshTokensRepository.findByToken(input.refreshToken);

    if (!storedRefreshToken) {
      throw new Error("Refresh token not found or revoked.");
    }

    // Check if refresh token is valid (not revoked, not expired)
    if (!storedRefreshToken.isValid()) {
      throw new Error("Refresh token expired or revoked. Please sign in again.");
    }

    // Get user to verify they still exist and are active
    const user = await this.usersRepository.findById(decoded.sub);

    if (!user) {
      throw new Error("User not found.");
    }

    if (!user.active) {
      throw new Error("User account is deactivated.");
    }

    // Revoke the old refresh token (rotate refresh token)
    await this.refreshTokensRepository.revokeRefreshToken(input.refreshToken);

    // Generate new access token (short-lived)
    const accessToken = jwt.sign(
      {
        sub: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        type: "access",
      },
      jwtSecret,
      {
        expiresIn: ACCESS_TOKEN_EXPIRES_IN,
      },
    );

    // Generate new refresh token (long-lived)
    const newRefreshTokenValue = jwt.sign(
      {
        sub: user.id,
        type: "refresh",
      },
      jwtSecret,
      {
        expiresIn: `${REFRESH_TOKEN_EXPIRES_IN_DAYS}d`,
      },
    );

    // Calculate expiration date for new refresh token
    const refreshTokenExpiresAt = new Date();
    refreshTokenExpiresAt.setDate(refreshTokenExpiresAt.getDate() + REFRESH_TOKEN_EXPIRES_IN_DAYS);

    // Store new refresh token in database
    const newRefreshToken = RefreshToken.create({
      userId: user.id,
      token: newRefreshTokenValue,
      expiresAt: refreshTokenExpiresAt,
    });

    await this.refreshTokensRepository.createRefreshToken(newRefreshToken);

    // Parse access token expiration (15m = 900 seconds)
    const accessTokenExpiresIn = 15 * 60;

    return {
      accessToken,
      refreshToken: newRefreshTokenValue,
      accessTokenExpiresIn,
    };
  }
}