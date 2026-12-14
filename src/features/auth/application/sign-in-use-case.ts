import type { UsersRepository, RefreshTokensRepository, SessionsRepository } from "@features/users/domain/repository";
import { RefreshToken } from "@features/users/domain/refresh-token";
import { Session } from "@features/users/domain/session";
import { verifyPassword } from "@shared/utils/password";
import jwt from "jsonwebtoken";

type SignInUseCaseDeps = {
  usersRepository: UsersRepository;
  refreshTokensRepository: RefreshTokensRepository;
  sessionsRepository: SessionsRepository;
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
  private readonly sessionsRepository: SessionsRepository;

  constructor({ usersRepository, refreshTokensRepository, sessionsRepository }: SignInUseCaseDeps) {
    this.usersRepository = usersRepository;
    this.refreshTokensRepository = refreshTokensRepository;
    this.sessionsRepository = sessionsRepository;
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

    // Revoke any existing session for this user (single session policy)
    await this.sessionsRepository.revokeAllUserSessions(user.id);

    // Generate access token (short-lived) - include role
    const accessToken = jwt.sign(
      {
        sub: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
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

    // Calculate expiration date for access token (session)
    const accessTokenExpiresAt = new Date();
    accessTokenExpiresAt.setMinutes(accessTokenExpiresAt.getMinutes() + 15);

    // Create session with access token
    const session = Session.create({
      userId: user.id,
      token: accessToken,
      expiresAt: accessTokenExpiresAt,
    });

    await this.sessionsRepository.createSession(session);

    // Parse access token expiration (15m = 900 seconds)
    const accessTokenExpiresIn = 15 * 60;

    return {
      accessToken,
      refreshToken: refreshTokenValue,
      accessTokenExpiresIn,
    };
  }
}