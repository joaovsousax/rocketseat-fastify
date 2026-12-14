import type { SessionsRepository, RefreshTokensRepository } from "@features/users/domain/repository";

type LogoutUseCaseDeps = {
  sessionsRepository: SessionsRepository;
  refreshTokensRepository: RefreshTokensRepository;
};

type LogoutInput = {
  accessToken: string;
  refreshToken?: string;
};

type LogoutOutput = {
  message: string;
};

export class LogoutUseCase {
  private readonly sessionsRepository: SessionsRepository;
  private readonly refreshTokensRepository: RefreshTokensRepository;

  constructor({ sessionsRepository, refreshTokensRepository }: LogoutUseCaseDeps) {
    this.sessionsRepository = sessionsRepository;
    this.refreshTokensRepository = refreshTokensRepository;
  }

  async execute(input: LogoutInput): Promise<LogoutOutput> {
    // Revoke the access token session
    await this.sessionsRepository.revokeSession(input.accessToken);

    // Optionally revoke the refresh token if provided
    if (input.refreshToken) {
      await this.refreshTokensRepository.revokeRefreshToken(input.refreshToken);
    }

    return {
      message: "Successfully logged out.",
    };
  }
}