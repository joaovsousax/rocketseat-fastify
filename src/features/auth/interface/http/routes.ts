import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import {
  errorResponseSchema,
  validationErrorResponseSchema,
} from "@shared/utils/http-schema";
import {
  signUpBodySchema,
  signUpResponseSchema,
} from "./schemas";
import { SignUpHandler } from "./handlers/sign-up-handler";

export const authRoutes: FastifyPluginAsyncZod = async (app) => {
  const signUpHandler = new SignUpHandler({
    signUpUseCase: app.signUpUseCase,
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
          500: errorResponseSchema,
        },
      },
    },
    signUpHandler.handle.bind(signUpHandler),
  );
};