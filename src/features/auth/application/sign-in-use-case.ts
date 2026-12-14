import type { UsersRepository, RefreshTokensRepository } from "@features/users/domain/repository";
import { RefreshToken } from "@features/users/domain/refresh-token";
import { verifyPassword } from "@shared/utils/password";
import jwt from "jsonwebtoken";

type SignInUseCaseDeps = {
  usersRepository: UsersRepository;
  refreshTokensRepository: RefreshTokensRepository;
};

type SignInInput = {
  email: string;
  password: string;
};

type SignInOutput = {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresIn: number; // in seconds
};

const ACCESS_TOKEN_EXPIRES_IN = "15m";
const REFRESH_TOKEN_EXPIRES_IN_DAYS = 7;

export class SignInUseCase {
  private readonly usersRepository: UsersRepository;
  private readonly refreshTokensRepository: RefreshTokensRepository;

  constructor({ usersRepository, refreshTokensRepository }: SignInUseCaseDeps) {
    this.usersRepository = usersRepository;
    this.refreshTokensRepository = refreshTokensRepository;
  }

  async execute(input: SignInInput): Promise<SignInOutput> {
    const user = await this.usersRepository.findByEmail(input.email);

    if (!user) {
      throw new Error("Invalid email or password.");
    }

    const isPasswordValid = await verifyPassword(user.password, input.password);

    if (!isPasswordValid) {
      throw new Error("Invalid email or password.");
    }

    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
      throw new Error("JWT_SECRET is not configured.");
    }

    // Generate access token (short-lived)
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

    // Generate refresh token (long-lived)
    const refreshTokenValue = jwt.sign(
      {
        sub: user.id,
        type: "refresh",
      },
      jwtSecret,
      {
        expiresIn: `${REFRESH_TOKEN_EXPIRES_IN_DAYS}d`,
      },
    );

    // Calculate expiration date for refresh token
    const refreshTokenExpiresAt = new Date();
    refreshTokenExpiresAt.setDate(refreshTokenExpiresAt.getDate() + REFRESH_TOKEN_EXPIRES_IN_DAYS);

    // Store refresh token in database
    const refreshToken = RefreshToken.create({
      userId: user.id,
      token: refreshTokenValue,
      expiresAt: refreshTokenExpiresAt,
    });

    await this.refreshTokensRepository.createRefreshToken(refreshToken);

    // Parse access token expiration (15m = 900 seconds)
    const accessTokenExpiresIn = 15 * 60;

    return {
      accessToken,
      refreshToken: refreshTokenValue,
      accessTokenExpiresIn,
    };
  }
}