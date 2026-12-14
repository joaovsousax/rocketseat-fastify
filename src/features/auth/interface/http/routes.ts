import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import {
  errorResponseSchema,
  validationErrorResponseSchema,
} from "@shared/utils/http-schema";
import {
  refreshTokenBodySchema,
  refreshTokenResponseSchema,
  signInBodySchema,
  signInResponseSchema,
  signUpBodySchema,
  signUpResponseSchema,
} from "./schemas";
import { RefreshTokenHandler } from "./handlers/refresh-token-handler";
import { SignInHandler } from "./handlers/sign-in-handler";
import { SignUpHandler } from "./handlers/sign-up-handler";

export const authRoutes: FastifyPluginAsyncZod = async (app) => {
  const signUpHandler = new SignUpHandler({
    signUpUseCase: app.signUpUseCase,
  });

  const signInHandler = new SignInHandler({
    signInUseCase: app.signInUseCase,
  });

  const refreshTokenHandler = new RefreshTokenHandler({
    refreshTokenUseCase: app.refreshTokenUseCase,
  });

  app.post(
    "/api/v2/auth/sign-up",
    {
      schema: {
        tags: ["Auth"],
        summary: "Sign up",
        description: "Creates a new user account.",
        operationId: "signUp",
        body: signUpBodySchema,
        response: {
          201: signUpResponseSchema,
          400: validationErrorResponseSchema,
          409: errorResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    signUpHandler.handle.bind(signUpHandler),
  );

  app.post(
    "/api/v2/auth/sign-in",
    {
      schema: {
        tags: ["Auth"],
        summary: "Sign in",
        description: "Authenticates a user with email and password.",
        operationId: "signIn",
        body: signInBodySchema,
        response: {
          200: signInResponseSchema,
          400: validationErrorResponseSchema,
          401: errorResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    signInHandler.handle.bind(signInHandler),
  );

  app.post(
    "/api/v2/auth/refresh",
    {
      schema: {
        tags: ["Auth"],
        summary: "Refresh access token",
        description: "Obtains a new access token using a refresh token.",
        operationId: "refreshToken",
        body: refreshTokenBodySchema,
        response: {
          200: refreshTokenResponseSchema,
          400: validationErrorResponseSchema,
          401: errorResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    refreshTokenHandler.handle.bind(refreshTokenHandler),
  );
};