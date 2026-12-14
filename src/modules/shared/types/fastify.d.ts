import "fastify";
import type { CreateVideoChaptersUseCase } from "@features/chapters/application/create-video-chapters-use-case";
import type { DeleteVideoChaptersUseCase } from "@features/chapters/application/delete-video-chapters-use-case";
import type { GetVideoChaptersUseCase } from "@features/chapters/application/get-video-chapters-use-case";
import type { CreateVideoTranscriptionUseCase } from "@features/transcriptions/application/create-video-transcription-use-case";
import type { DeleteVideoTranscriptionUseCase } from "@features/transcriptions/application/delete-video-transcription-use-case";
import type { GetVideoTranscriptionUseCase } from "@features/transcriptions/application/get-video-transcription-use-case";
import type { CreateVideoUseCase } from "@features/videos/application/create-video-use-case";
import type { GetVideoByIdUseCase } from "@features/videos/application/get-video-by-id-use-case";
import type { ListVideosUseCase } from "@features/videos/application/list-videos-use-case";
import type { SignInUseCase } from "@features/auth/application/sign-in-use-case";
import type { SignUpUseCase } from "@features/auth/application/sign-up-use-case";
import type { RefreshTokenUseCase } from "@features/auth/application/refresh-token-use-case";
import type { LogoutUseCase } from "@features/auth/application/logout-use-case";

export interface UserPayload {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
}

declare module "fastify" {
  interface FastifyInstance {
    createVideoUseCase: CreateVideoUseCase;
    getVideoByIdUseCase: GetVideoByIdUseCase;
    listVideosUseCase: ListVideosUseCase;
    createVideoTranscriptionUseCase: CreateVideoTranscriptionUseCase;
    getVideoTranscriptionUseCase: GetVideoTranscriptionUseCase;
    deleteVideoTranscriptionUseCase: DeleteVideoTranscriptionUseCase;
    createVideoChaptersUseCase: CreateVideoChaptersUseCase;
    getVideoChaptersUseCase: GetVideoChaptersUseCase;
    deleteVideoChaptersUseCase: DeleteVideoChaptersUseCase;
    signInUseCase: SignInUseCase;
    signUpUseCase: SignUpUseCase;
    refreshTokenUseCase: RefreshTokenUseCase;
    logoutUseCase: LogoutUseCase;
  }

  interface FastifyRequest {
    user: UserPayload;
  }
}
